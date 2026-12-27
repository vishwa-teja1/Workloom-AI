"""Application configuration loaded from environment variables."""

import os
from dataclasses import dataclass, field
from pathlib import Path
from dotenv import load_dotenv

load_dotenv()

BACKEND_ROOT = Path(__file__).resolve().parent.parent


def _parse_origins(raw_origins: str) -> list[str]:
    """Convert a comma-separated CORS_ORIGINS string into a clean list."""
    return [origin.strip() for origin in raw_origins.split(",") if origin.strip()]


@dataclass(frozen=True)
class Settings:
    """Centralized, read-only settings for the FastAPI application."""

    app_name: str = os.getenv("APP_NAME", "Workloom AI")
    app_env: str = os.getenv("APP_ENV", "development")
    app_version: str = os.getenv("APP_VERSION", "1.0.0")
    api_prefix: str = os.getenv("API_PREFIX", "/api")

    # AI configuration (Ollama local model or deterministic fallback)
    ai_provider: str = os.getenv("AI_PROVIDER", "deterministic")
    ollama_base_url: str = os.getenv("OLLAMA_BASE_URL", "http://localhost:11434")
    ollama_model: str = os.getenv("OLLAMA_MODEL", "qwen2.5:3b")
    ollama_timeout_seconds: float = float(os.getenv("OLLAMA_TIMEOUT_SECONDS", "25"))

    # File upload & execution safety limits
    max_upload_size_mb: int = int(os.getenv("MAX_UPLOAD_SIZE_MB", "10"))
    max_execution_seconds: int = int(os.getenv("MAX_EXECUTION_SECONDS", "60"))
    upload_dir: Path = field(
        default_factory=lambda: Path(
            os.getenv("UPLOAD_DIR", str(BACKEND_ROOT / "tmp" / "uploads"))
        ).resolve()
    )
    output_dir: Path = field(
        default_factory=lambda: Path(
            os.getenv("OUTPUT_DIR", str(BACKEND_ROOT / "tmp" / "outputs"))
        ).resolve()
    )
    sample_dir: Path = field(default_factory=lambda: (BACKEND_ROOT / "sample_data").resolve())

    # Database
    database_url: str = os.getenv(
        "DATABASE_URL",
        f"sqlite:///{(BACKEND_ROOT / 'workloom.db').as_posix()}",
    )

    cors_origins: list[str] = field(
        default_factory=lambda: _parse_origins(
            os.getenv(
                "CORS_ORIGINS",
                "http://localhost:5173,http://127.0.0.1:5173",
            )
        )
    )

    @property
    def max_upload_size_bytes(self) -> int:
        return self.max_upload_size_mb * 1024 * 1024


settings = Settings()
settings.upload_dir.mkdir(parents=True, exist_ok=True)
settings.output_dir.mkdir(parents=True, exist_ok=True)
