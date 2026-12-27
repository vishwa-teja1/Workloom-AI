"""FastAPI application entry point for Workloom AI."""

from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.executions import router as executions_router
from app.api.files import router as files_router
from app.api.health import router as health_router
from app.api.system import router as system_router
from app.api.workflows import router as workflows_router
from app.config import settings
from app.database.session import init_db


@asynccontextmanager
async def lifespan(_app: FastAPI):
    """Initialize SQLite tables and storage directories on startup."""
    settings.upload_dir.mkdir(parents=True, exist_ok=True)
    settings.output_dir.mkdir(parents=True, exist_ok=True)
    init_db()
    yield


def create_app() -> FastAPI:
    """Create and configure the FastAPI application instance."""
    application = FastAPI(
        title=f"{settings.app_name} API",
        version=settings.app_version,
        description=(
            "Backend API for Workloom AI — turns natural-language instructions "
            "into validated, editable, and executable workflows."
        ),
        lifespan=lifespan,
    )

    application.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins,
        allow_credentials=False,
        allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
        allow_headers=["Content-Type", "Accept"],
    )

    application.include_router(health_router, prefix=settings.api_prefix)
    application.include_router(files_router, prefix=settings.api_prefix)
    application.include_router(workflows_router, prefix=settings.api_prefix)
    application.include_router(executions_router, prefix=settings.api_prefix)
    application.include_router(system_router, prefix=settings.api_prefix)

    @application.get("/", tags=["System"])
    def read_root() -> dict[str, str]:
        return {
            "service": settings.app_name,
            "tagline": "Turn instructions into actions.",
            "health_endpoint": f"{settings.api_prefix}/health",
            "docs": "/docs",
        }

    return application


app = create_app()
