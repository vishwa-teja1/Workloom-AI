"""Execution history, detail inspection, and safe artifact download routes."""

from pathlib import Path

from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

from app.config import settings
from app.database.models import Execution, Workflow
from app.database.session import get_db
from app.schemas.workflow import ExecutionHistoryItem, ExecutionResponse

router = APIRouter(prefix="/executions", tags=["Executions"])

ALLOWED_ARTIFACT_TYPES = {"csv", "xlsx", "pdf"}


@router.get("", response_model=list[ExecutionHistoryItem])
def list_executions(db: Session = Depends(get_db)) -> list[ExecutionHistoryItem]:
    rows = db.query(Execution).order_by(Execution.started_at.desc()).all()
    items: list[ExecutionHistoryItem] = []
    for ex in rows:
        wf = db.query(Workflow).filter(Workflow.id == ex.workflow_id).first()
        summary = ex.summary_json or {}
        artifacts = ex.artifacts_json or {}
        items.append(
            ExecutionHistoryItem(
                id=ex.id,
                workflow_id=ex.workflow_id,
                workflow_name=wf.name if wf else "Deleted Workflow",
                status=ex.status,
                started_at=ex.started_at,
                completed_at=ex.completed_at,
                duration_ms=ex.duration_ms,
                input_rows=summary.get("input_rows"),
                output_rows=summary.get("output_rows"),
                error_message=ex.error_message,
                available_downloads=list(artifacts.keys()),
            )
        )
    return items


@router.get("/{execution_id}", response_model=ExecutionResponse)
def get_execution(execution_id: str, db: Session = Depends(get_db)) -> ExecutionResponse:
    ex = db.query(Execution).filter(Execution.id == execution_id).first()
    if ex is None:
        raise HTTPException(status_code=404, detail="Execution not found.")
    wf = db.query(Workflow).filter(Workflow.id == ex.workflow_id).first()
    return ExecutionResponse(
        id=ex.id,
        workflow_id=ex.workflow_id,
        workflow_name=wf.name if wf else "Workflow",
        instruction=wf.instruction if wf else "",
        status=ex.status,
        approved_at=ex.approved_at,
        started_at=ex.started_at,
        completed_at=ex.completed_at,
        duration_ms=ex.duration_ms,
        error_message=ex.error_message,
        step_logs=ex.step_logs_json or [],
        summary=ex.summary_json or {},
        artifacts=ex.artifacts_json or {},
        preview=ex.preview_json or {},
        charts=ex.charts_json or [],
    )


@router.get("/{execution_id}/download/{artifact_type}")
def download_execution_artifact(
    execution_id: str,
    artifact_type: str,
    db: Session = Depends(get_db),
) -> FileResponse:
    """Safely serve an allowlisted generated output file (csv, xlsx, or pdf)."""
    kind = artifact_type.lower()
    if kind not in ALLOWED_ARTIFACT_TYPES:
        raise HTTPException(status_code=400, detail="Unsupported download format.")

    ex = db.query(Execution).filter(Execution.id == execution_id).first()
    if ex is None:
        raise HTTPException(status_code=404, detail="Execution not found.")

    artifact = (ex.artifacts_json or {}).get(kind)
    if not artifact:
        raise HTTPException(status_code=404, detail=f"No {kind.upper()} artifact was generated for this run.")

    safe_filename = Path(str(artifact.get("filename", f"output.{kind}"))).name
    target = (settings.output_dir / ex.id / safe_filename).resolve()
    if settings.output_dir not in target.parents or not target.exists():
        raise HTTPException(status_code=404, detail="Generated output file is no longer available on disk.")

    return FileResponse(
        path=str(target),
        media_type=artifact.get("mime_type", "application/octet-stream"),
        filename=safe_filename,
    )
