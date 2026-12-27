"""Workflow generation, validation, editing, templates, and approved execution routes."""

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.ai.generator import generate_workflow
from app.ai.templates import TEMPLATES
from app.database.models import Execution, UploadedFile, Workflow
from app.database.session import get_db
from app.schemas.workflow import (
    ExecutionResponse,
    ValidationResultSchema,
    WorkflowExecuteRequest,
    WorkflowGenerateRequest,
    WorkflowResponse,
    WorkflowSummaryItem,
    WorkflowUpdateRequest,
    WorkflowValidateRequest,
)
from app.workflow.engine import execute_workflow
from app.workflow.registry import list_operations
from app.workflow.validator import validate_workflow

router = APIRouter(tags=["Workflows"])


def _load_file_metadata(db: Session, file_ids: list[str]) -> tuple[list[str], list[str]]:
    if not file_ids:
        return [], []
    records = db.query(UploadedFile).filter(UploadedFile.id.in_(file_ids)).all()
    file_types = [r.file_type for r in records]
    columns: list[str] = []
    for r in records:
        if r.columns_json:
            columns = r.columns_json
            break
    return file_types, columns


def _execution_to_response(execution: Execution, workflow: Workflow) -> ExecutionResponse:
    return ExecutionResponse(
        id=execution.id,
        workflow_id=execution.workflow_id,
        workflow_name=workflow.name,
        instruction=workflow.instruction,
        status=execution.status,
        approved_at=execution.approved_at,
        started_at=execution.started_at,
        completed_at=execution.completed_at,
        duration_ms=execution.duration_ms,
        error_message=execution.error_message,
        step_logs=execution.step_logs_json,
        summary=execution.summary_json,
        artifacts=execution.artifacts_json,
        preview=execution.preview_json,
        charts=execution.charts_json,
    )


@router.get("/operations")
def get_allowlisted_operations() -> dict:
    """Return metadata for every allowlisted workflow operation."""
    return {"operations": list_operations()}


@router.get("/templates")
def get_workflow_templates() -> dict:
    """Return ready-to-use workflow prompt templates."""
    return {"templates": TEMPLATES}


@router.post("/workflows/generate", response_model=WorkflowResponse, status_code=201)
def create_generated_workflow(
    payload: WorkflowGenerateRequest,
    db: Session = Depends(get_db),
) -> Workflow:
    """Generate and validate a structured workflow from plain English (never auto-executes)."""
    file_types, columns = _load_file_metadata(db, payload.file_ids)
    definition, mode, explanation, validation = generate_workflow(
        payload.instruction,
        file_types=file_types or None,
        columns=columns or None,
        prefer_ai=payload.prefer_ai,
    )

    workflow = Workflow(
        name=definition.name,
        description=definition.description,
        instruction=payload.instruction.strip(),
        generator_mode=mode,
        explanation=explanation,
        definition_json=definition.model_dump(),
        input_file_ids_json=payload.file_ids,
        is_valid=validation.is_valid,
        validation_issues_json=[i.model_dump() for i in validation.issues],
    )
    db.add(workflow)
    db.commit()
    db.refresh(workflow)
    return workflow


@router.post("/workflows/validate", response_model=ValidationResultSchema)
def validate_workflow_endpoint(
    payload: WorkflowValidateRequest,
    db: Session = Depends(get_db),
) -> ValidationResultSchema:
    file_types, columns = _load_file_metadata(db, payload.input_file_ids)
    return validate_workflow(
        payload.definition,
        available_columns=columns or None,
        attached_file_types=file_types or None,
    )


@router.get("/workflows", response_model=list[WorkflowSummaryItem])
def list_workflows(db: Session = Depends(get_db)) -> list[WorkflowSummaryItem]:
    workflows = db.query(Workflow).order_by(Workflow.updated_at.desc()).all()
    items: list[WorkflowSummaryItem] = []
    for wf in workflows:
        last_exec = (
            db.query(Execution)
            .filter(Execution.workflow_id == wf.id)
            .order_by(Execution.started_at.desc())
            .first()
        )
        steps = wf.definition_json.get("steps", []) if isinstance(wf.definition_json, dict) else []
        items.append(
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
    return items


@router.get("/workflows/{workflow_id}", response_model=WorkflowResponse)
def get_workflow(workflow_id: str, db: Session = Depends(get_db)) -> Workflow:
    wf = db.query(Workflow).filter(Workflow.id == workflow_id).first()
    if wf is None:
        raise HTTPException(status_code=404, detail="Workflow not found.")
    return wf


@router.put("/workflows/{workflow_id}", response_model=WorkflowResponse)
def update_workflow(
    workflow_id: str,
    payload: WorkflowUpdateRequest,
    db: Session = Depends(get_db),
) -> Workflow:
    wf = db.query(Workflow).filter(Workflow.id == workflow_id).first()
    if wf is None:
        raise HTTPException(status_code=404, detail="Workflow not found.")

    file_ids = payload.input_file_ids if payload.input_file_ids is not None else wf.input_file_ids_json
    file_types, columns = _load_file_metadata(db, file_ids)
    validation = validate_workflow(
        payload.definition,
        available_columns=columns or None,
        attached_file_types=file_types or None,
    )

    wf.name = payload.name or payload.definition.name
    wf.description = (
        payload.description if payload.description is not None else payload.definition.description
    )
    wf.definition_json = payload.definition.model_dump()
    wf.input_file_ids_json = file_ids
    wf.is_valid = validation.is_valid
    wf.validation_issues_json = [i.model_dump() for i in validation.issues]

    db.commit()
    db.refresh(wf)
    return wf


@router.delete("/workflows/{workflow_id}", status_code=204)
def delete_workflow(workflow_id: str, db: Session = Depends(get_db)) -> None:
    wf = db.query(Workflow).filter(Workflow.id == workflow_id).first()
    if wf is None:
        raise HTTPException(status_code=404, detail="Workflow not found.")
    db.delete(wf)
    db.commit()


@router.post("/workflows/{workflow_id}/execute", response_model=ExecutionResponse, status_code=201)
def execute_approved_workflow(
    workflow_id: str,
    payload: WorkflowExecuteRequest,
    db: Session = Depends(get_db),
) -> ExecutionResponse:
    """Execute a workflow ONLY after explicit user approval (approved=true)."""
    if not payload.approved:
        raise HTTPException(
            status_code=400,
            detail=(
                "Explicit user approval is required before executing any workflow. "
                "Review the steps and send approved=true."
            ),
        )

    wf = db.query(Workflow).filter(Workflow.id == workflow_id).first()
    if wf is None:
        raise HTTPException(status_code=404, detail="Workflow not found.")

    try:
        execution = execute_workflow(
            wf,
            db=db,
            input_file_ids=payload.input_file_ids,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    return _execution_to_response(execution, wf)
