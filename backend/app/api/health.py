"""Health-check API route."""

import platform
from datetime import datetime, timezone
from fastapi import APIRouter

from app.config import settings
from app.schemas.health import HealthResponse

router = APIRouter(tags=["System"])


@router.get(
    "/health",
    response_model=HealthResponse,
    summary="Check backend API health",
)
def get_health() -> HealthResponse:
    """Return live status metadata so the frontend can verify connectivity."""
    return HealthResponse(
        status="ok",
        service=settings.app_name,
        version=settings.app_version,
        environment=settings.app_env,
        stage="Full Platform — v1.0",
        ai_mode=settings.ai_provider,
        python_version=platform.python_version(),
        timestamp=datetime.now(timezone.utc),
        message="Workloom AI backend is running with SQLite, file processing, and execution engine ready.",
    )
