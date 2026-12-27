"""Pydantic schemas for workflows, operations, validation, and executions."""

from datetime import datetime
from typing import Any, Literal
from pydantic import BaseModel, ConfigDict, Field


class WorkflowStepSchema(BaseModel):
    id: str = Field(min_length=1, max_length=64, pattern=r"^[a-zA-Z0-9_-]+$")
    operation: str = Field(min_length=1, max_length=80)
    parameters: dict[str, Any] = Field(default_factory=dict)
    depends_on: list[str] = Field(default_factory=list)
    label: str | None = None


class WorkflowDefinitionSchema(BaseModel):
    name: str = Field(min_length=1, max_length=200)
    description: str = Field(default="", max_length=1000)
    steps: list[WorkflowStepSchema] = Field(min_length=1, max_length=30)


class ValidationIssueSchema(BaseModel):
    severity: Literal["error", "warning"]
    step_id: str | None = None
    code: str
    message: str


class ValidationResultSchema(BaseModel):
    is_valid: bool
    issues: list[ValidationIssueSchema] = []
    execution_order: list[str] = []


class WorkflowGenerateRequest(BaseModel):
    instruction: str = Field(min_length=3, max_length=3000)
    file_ids: list[str] = Field(default_factory=list)
    prefer_ai: Literal["auto", "ollama", "deterministic"] = "auto"


class WorkflowUpdateRequest(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=200)
    description: str | None = Field(default=None, max_length=1000)
    definition: WorkflowDefinitionSchema
    input_file_ids: list[str] | None = None


class WorkflowValidateRequest(BaseModel):
    definition: WorkflowDefinitionSchema
    input_file_ids: list[str] = Field(default_factory=list)


class WorkflowExecuteRequest(BaseModel):
    approved: bool = Field(
        default=False,
        description="Must be explicitly true to execute a validated workflow.",
    )
    input_file_ids: list[str] | None = None


class WorkflowResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    name: str
    description: str
    instruction: str
    generator_mode: str
    explanation: str
    definition_json: dict[str, Any]
    input_file_ids_json: list[str]
    is_valid: bool
    validation_issues_json: list[dict[str, Any]]
    created_at: datetime
    updated_at: datetime


class WorkflowSummaryItem(BaseModel):
    id: str
    name: str
    description: str
    instruction: str
    generator_mode: str
    step_count: int
    is_valid: bool
    last_execution_status: str | None = None
    last_execution_id: str | None = None
    created_at: datetime
    updated_at: datetime


class ExecutionStepLogSchema(BaseModel):
    step_id: str
    operation: str
    label: str
    status: Literal["completed", "failed", "skipped"]
    duration_ms: int
    input_rows: int | None = None
    output_rows: int | None = None
    message: str
    error: str | None = None
    details: dict[str, Any] = {}


class ExecutionResponse(BaseModel):
    id: str
    workflow_id: str
    workflow_name: str
    instruction: str
    status: str
    approved_at: datetime
    started_at: datetime
    completed_at: datetime | None = None
    duration_ms: int
    error_message: str | None = None
    step_logs: list[dict[str, Any]]
    summary: dict[str, Any]
    artifacts: dict[str, Any]
    preview: dict[str, Any]
    charts: list[dict[str, Any]]


class ExecutionHistoryItem(BaseModel):
    id: str
    workflow_id: str
    workflow_name: str
    status: str
    started_at: datetime
    completed_at: datetime | None = None
    duration_ms: int
    input_rows: int | None = None
    output_rows: int | None = None
    error_message: str | None = None
    available_downloads: list[str] = []


class DashboardStatsResponse(BaseModel):
    total_workflows: int
    total_executions: int
    successful_executions: int
    failed_executions: int
    total_files: int
    recent_workflows: list[WorkflowSummaryItem]
    recent_executions: list[ExecutionHistoryItem]
