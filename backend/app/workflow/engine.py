"""Approved workflow execution engine using only allowlisted operations."""

from __future__ import annotations

import time
import uuid
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

from sqlalchemy.orm import Session

from app.config import settings
from app.data_processing.io_helpers import dataframe_to_preview
from app.database.models import Execution, UploadedFile, Workflow
from app.operations.handlers import OPERATION_HANDLERS, ExecutionContext
from app.schemas.workflow import WorkflowDefinitionSchema
from app.workflow.registry import OPERATION_MAP
from app.workflow.validator import validate_workflow


def execute_workflow(
    workflow: Workflow,
    *,
    db: Session,
    input_file_ids: list[str] | None = None,
) -> Execution:
    """Execute a validated, user-approved workflow and persist real results to SQLite."""
    definition = WorkflowDefinitionSchema.model_validate(workflow.definition_json)

    file_ids = input_file_ids if input_file_ids is not None else workflow.input_file_ids_json
    attached_files: list[UploadedFile] = []
    if file_ids:
        records = db.query(UploadedFile).filter(UploadedFile.id.in_(file_ids)).all()
        by_id = {r.id: r for r in records}
        attached_files = [by_id[fid] for fid in file_ids if fid in by_id]

    available_cols: list[str] = []
    for f in attached_files:
        if f.columns_json:
            available_cols.extend(f.columns_json)
            break

    validation = validate_workflow(
        definition,
        available_columns=available_cols or None,
        attached_file_types=[f.file_type for f in attached_files] if attached_files else None,
    )
    if not validation.is_valid:
        errors = "; ".join(i.message for i in validation.issues if i.severity == "error")
        raise ValueError(f"Workflow failed validation: {errors}")

    execution_id = str(uuid.uuid4())
    output_dir: Path = (settings.output_dir / execution_id).resolve()
    output_dir.mkdir(parents=True, exist_ok=True)

    started_at = datetime.now(timezone.utc)
    start_perf = time.perf_counter()

    ctx = ExecutionContext(
        execution_id=execution_id,
        workflow_name=workflow.name,
        instruction=workflow.instruction,
        input_files=attached_files,
        output_dir=output_dir,
    )

    step_by_id = {s.id: s for s in definition.steps}
    overall_status = "completed"
    overall_error: str | None = None

    for step_id in validation.execution_order:
        step = step_by_id[step_id]
        spec = OPERATION_MAP[step.operation]
        handler = OPERATION_HANDLERS[step.operation]
        step_label = step.label or spec.label

        # Enforce execution time budget
        elapsed_total = time.perf_counter() - start_perf
        if elapsed_total > settings.max_execution_seconds:
            overall_status = "failed"
            overall_error = f"Execution exceeded time limit of {settings.max_execution_seconds} seconds."
            ctx.step_logs.append(
                {
                    "step_id": step.id,
                    "operation": step.operation,
                    "label": step_label,
                    "status": "skipped",
                    "duration_ms": 0,
                    "input_rows": int(len(ctx.df)) if ctx.df is not None else None,
                    "output_rows": None,
                    "message": "Skipped due to execution timeout.",
                    "error": overall_error,
                    "details": {},
                }
            )
            continue

        if overall_status == "failed":
            ctx.step_logs.append(
                {
                    "step_id": step.id,
                    "operation": step.operation,
                    "label": step_label,
                    "status": "skipped",
                    "duration_ms": 0,
                    "input_rows": int(len(ctx.df)) if ctx.df is not None else None,
                    "output_rows": None,
                    "message": "Skipped because an earlier step failed.",
                    "error": None,
                    "details": {},
                }
            )
            continue

        in_rows = int(len(ctx.df)) if ctx.df is not None else None
        step_perf = time.perf_counter()
        try:
            message, details = handler(ctx, step.parameters)
            step_ms = max(1, int((time.perf_counter() - step_perf) * 1000))
            out_rows = int(len(ctx.df)) if ctx.df is not None else None
            ctx.step_logs.append(
                {
                    "step_id": step.id,
                    "operation": step.operation,
                    "label": step_label,
                    "status": "completed",
                    "duration_ms": step_ms,
                    "input_rows": in_rows,
                    "output_rows": out_rows,
                    "message": message,
                    "error": None,
                    "details": details,
                }
            )
        except Exception as exc:
            step_ms = max(1, int((time.perf_counter() - step_perf) * 1000))
            overall_status = "failed"
            overall_error = f"Step '{step_label}' failed: {exc}"
            ctx.step_logs.append(
                {
                    "step_id": step.id,
                    "operation": step.operation,
                    "label": step_label,
                    "status": "failed",
                    "duration_ms": step_ms,
                    "input_rows": in_rows,
                    "output_rows": None,
                    "message": f"Failed during {step_label}.",
                    "error": str(exc),
                    "details": {},
                }
            )

    completed_at = datetime.now(timezone.utc)
    duration_ms = max(1, int((time.perf_counter() - start_perf) * 1000))

    # Build final preview payload from actual outputs
    preview: dict[str, Any] = {}
    if ctx.aggregated_df is not None and not ctx.aggregated_df.empty:
        preview["aggregated"] = dataframe_to_preview(ctx.aggregated_df, max_rows=25)
    if ctx.cleaned_df is not None:
        preview["data"] = dataframe_to_preview(ctx.cleaned_df, max_rows=25)
        ctx.summary.setdefault("output_rows", int(len(ctx.cleaned_df)))
        ctx.summary.setdefault("output_columns", int(len(ctx.cleaned_df.columns)))
    if ctx.extracted_text is not None:
        preview["pdf_text"] = {
            "kind": "pdf",
            "text": ctx.extracted_text[:6000],
            "char_count": len(ctx.extracted_text),
            "warning": ctx.summary.get("pdf_warning"),
        }

    # Public artifact metadata (never expose raw absolute server path in API responses!)
    public_artifacts: dict[str, dict[str, Any]] = {}
    for key, info in ctx.artifacts.items():
        public_artifacts[key] = {
            "type": info["type"],
            "filename": info["filename"],
            "size_bytes": info["size_bytes"],
            "mime_type": info["mime_type"],
            "download_url": f"{settings.api_prefix}/executions/{execution_id}/download/{key}",
        }

    execution = Execution(
        id=execution_id,
        workflow_id=workflow.id,
        status=overall_status,
        approved_at=started_at,
        started_at=started_at,
        completed_at=completed_at,
        duration_ms=duration_ms,
        error_message=overall_error,
        step_logs_json=ctx.step_logs,
        summary_json=ctx.summary,
        artifacts_json=public_artifacts,
        preview_json=preview,
        charts_json=ctx.charts,
    )
    db.add(execution)
    db.commit()
    db.refresh(execution)
    return execution
