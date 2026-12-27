"""Pydantic response schemas for system health endpoints."""

from datetime import datetime
from typing import Literal
from pydantic import BaseModel, Field


class HealthResponse(BaseModel):
    """Structured response returned by GET /api/health."""

    status: Literal["ok"] = Field(description="Current API health status.")
    service: str = Field(description="Service name.")
    version: str = Field(description="Current API version.")
    environment: str = Field(description="Active runtime environment.")
    stage: str = Field(description="Current Workloom AI build stage.")
    ai_mode: str = Field(
        description="Configured workflow generation mode (ollama or deterministic)."
    )
    python_version: str = Field(description="Python runtime version.")
    timestamp: datetime = Field(description="Server UTC timestamp (ISO 8601).")
    message: str = Field(description="Human-readable status summary.")
