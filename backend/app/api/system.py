"""System overview, AI connectivity status, and temp-file cleanup routes."""

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.ai.ollama_client import check_ollama_status
from app.config import settings
from app.database.models import Execution, UploadedFile, Workflow
from app.database.session import get_db
from app.schemas.workflow import (
    DashboardStatsResponse,
    ExecutionHistoryItem,
    WorkflowSummaryItem,
)
from app.services.file_service import cleanup_orphaned_temp_files

router = APIRouter(prefix="/system", tags=["System"])


@router.get("/dashboard", response_model=DashboardStatsResponse)
def get_dashboard_stats(db: Session = Depends(get_db)) -> DashboardStatsResponse:
    total_workflows = db.query(Workflow).count()
    total_executions = db.query(Execution).count()
    successful_executions = db.query(Execution).filter(Execution.status == "completed").count()
    failed_executions = db.query(Execution).filter(Execution.status == "failed").count()
    total_files = db.query(UploadedFile).count()

    recent_wf_rows = db.query(Workflow).order_by(Workflow.updated_at.desc()).limit(5).all()
    recent_workflows: list[WorkflowSummaryItem] = []
    for wf in recent_wf_rows:
        last_exec = (
            db.query(Execution)
            .filter(Execution.workflow_id == wf.id)
            .order_by(Execution.started_at.desc())
            .first()
        )
        steps = wf.definition_json.get("steps", []) if isinstance(wf.definition_json, dict) else []
        recent_workflows.append(
            WorkflowSummaryItem(
                id=wf.id,
                name=wf.name,
                description=wf.description,
                instruction=wf.instruction,
                generator_mode=wf.generator_mode,
                step_count=len(steps),
                is_valid=wf.is_valid,
                last_execution_status=last_exec.status if last_exec else None,
                last_execution_id=last_exec.id if last_exec else None,
                created_at=wf.created_at,
                updated_at=wf.updated_at,
            )
        )

    recent_exec_rows = db.query(Execution).order_by(Execution.started_at.desc()).limit(5).all()
    recent_executions: list[ExecutionHistoryItem] = []
    for ex in recent_exec_rows:
        wf = db.query(Workflow).filter(Workflow.id == ex.workflow_id).first()
        summary = ex.summary_json or {}
        artifacts = ex.artifacts_json or {}
        recent_executions.append(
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

    return DashboardStatsResponse(
        total_workflows=total_workflows,
        total_executions=total_executions,
        successful_executions=successful_executions,
        failed_executions=failed_executions,
        total_files=total_files,
        recent_workflows=recent_workflows,
        recent_executions=recent_executions,
    )


@router.get("/ai-status")
def get_ai_status() -> dict:
    """Return configured AI provider and live local Ollama reachability."""
    ollama = check_ollama_status()
    return {
        "configured_provider": settings.ai_provider,
        "max_upload_size_mb": settings.max_upload_size_mb,
        "max_execution_seconds": settings.max_execution_seconds,
        "ollama": ollama,
    }


@router.post("/cleanup-temp")
def cleanup_temp_storage(db: Session = Depends(get_db)) -> dict:
    """Clean up orphaned temporary upload files not referenced in SQLite."""
    return cleanup_orphaned_temp_files(db)
