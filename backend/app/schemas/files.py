"""Pydantic schemas for uploaded files."""

from datetime import datetime
from typing import Any
from pydantic import BaseModel, ConfigDict


class FileResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    original_name: str
    file_type: str
    size_bytes: int
    row_count: int | None = None
    column_count: int | None = None
    page_count: int | None = None
    columns_json: list[str] = []
    preview_json: dict[str, Any] = {}
    created_at: datetime


class FileListResponse(BaseModel):
    files: list[FileResponse]
