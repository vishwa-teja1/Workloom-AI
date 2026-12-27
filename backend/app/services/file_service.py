"""Secure file upload validation, storage, previewing, and cleanup."""

from __future__ import annotations

import shutil
import uuid
from pathlib import Path
from typing import Any

from fastapi import HTTPException, UploadFile
from sqlalchemy.orm import Session

from app.config import settings
from app.data_processing.io_helpers import (
    dataframe_to_preview,
    extract_pdf_content,
    read_csv_dataframe,
    read_excel_dataframe,
)
from app.database.models import UploadedFile

ALLOWED_EXTENSIONS = {".csv", ".xlsx", ".xls", ".pdf"}

# Magic-byte signatures for binary content validation
ZIP_SIGNATURE = b"PK\x03\x04"  # XLSX is a zip archive
OLE_SIGNATURE = b"\xd0\xcf\x11\xe0\xa1\xb1\x1a\xe1"  # Legacy XLS OLE container
PDF_SIGNATURE = b"%PDF-"


def _safe_display_name(filename: str) -> str:
    """Strip directory paths so display names never leak server/client paths."""
    cleaned = Path(filename or "upload").name.strip()
    return cleaned[:200] or "upload"


def _validate_content(file_bytes: bytes, ext: str) -> None:
    """Verify file bytes match the claimed extension to block disguised executables."""
    if not file_bytes:
        raise HTTPException(status_code=400, detail="Uploaded file is empty.")

    if ext == ".pdf" and not file_bytes.startswith(PDF_SIGNATURE):
        raise HTTPException(
            status_code=400,
            detail="File content does not match a valid PDF document.",
        )

    if ext == ".xlsx" and not file_bytes.startswith(ZIP_SIGNATURE):
        raise HTTPException(
            status_code=400,
            detail="File content does not match a valid XLSX Excel workbook.",
        )

    if ext == ".xls" and not file_bytes.startswith(OLE_SIGNATURE):
        raise HTTPException(
            status_code=400,
            detail="File content does not match a valid XLS Excel workbook.",
        )

    if ext == ".csv":
        # Reject binary files disguised as CSV (null bytes in leading chunk)
        if b"\x00" in file_bytes[:4096]:
            raise HTTPException(
                status_code=400,
                detail="File appears to be binary rather than a plain-text CSV.",
            )


def _extract_file_metadata(path: Path, file_type: str) -> dict[str, Any]:
    """Read preview and schema metadata from a newly stored file."""
    if file_type == "csv":
        df = read_csv_dataframe(path)
        return {
            "row_count": int(len(df)),
            "column_count": int(len(df.columns)),
            "page_count": None,
            "columns_json": [str(c) for c in df.columns],
            "preview_json": dataframe_to_preview(df, max_rows=10),
        }

    if file_type in {"xlsx", "xls"}:
        df = read_excel_dataframe(path)
        return {
            "row_count": int(len(df)),
            "column_count": int(len(df.columns)),
            "page_count": None,
            "columns_json": [str(c) for c in df.columns],
            "preview_json": dataframe_to_preview(df, max_rows=10),
        }

    if file_type == "pdf":
        info = extract_pdf_content(path)
        return {
            "row_count": None,
            "column_count": None,
            "page_count": info["page_count"],
            "columns_json": [],
            "preview_json": {
                "kind": "pdf",
                "page_count": info["page_count"],
                "word_count": info["word_count"],
                "char_count": info["char_count"],
                "text_excerpt": info["text"][:1500],
                "warning": info["warning"],
            },
        }

    raise HTTPException(status_code=400, detail=f"Unsupported file type: {file_type}")


def resolve_uploaded_path(stored_name: str) -> Path:
    """Safely resolve a stored upload path and prevent directory traversal."""
    candidate = (settings.upload_dir / Path(stored_name).name).resolve()
    if settings.upload_dir not in candidate.parents:
        raise HTTPException(status_code=400, detail="Invalid file storage path.")
    return candidate


async def save_uploaded_file(upload: UploadFile, db: Session) -> UploadedFile:
    """Validate, persist to disk under a UUID name, inspect metadata, and record in SQLite."""
    display_name = _safe_display_name(upload.filename or "")
    ext = Path(display_name).suffix.lower()

    if ext not in ALLOWED_EXTENSIONS:
        allowed = ", ".join(sorted(ALLOWED_EXTENSIONS))
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported file extension '{ext or 'none'}'. Allowed types: {allowed}.",
        )

    # Read up to max_upload_size_bytes + 1 to reject oversized payloads safely.
    content = await upload.read(settings.max_upload_size_bytes + 1)
    if len(content) > settings.max_upload_size_bytes:
        raise HTTPException(
            status_code=413,
            detail=f"File exceeds maximum allowed size of {settings.max_upload_size_mb} MB.",
        )

    _validate_content(content, ext)

    file_type = ext.lstrip(".")
    file_id = str(uuid.uuid4())
    stored_name = f"{file_id}{ext}"
    destination = resolve_uploaded_path(stored_name)

    try:
        destination.write_bytes(content)
        metadata = _extract_file_metadata(destination, file_type)
    except HTTPException:
        destination.unlink(missing_ok=True)
        raise
    except Exception as exc:
        destination.unlink(missing_ok=True)
        raise HTTPException(
            status_code=400,
            detail=f"Could not parse the uploaded {file_type.upper()} file: {exc}",
        ) from exc

    record = UploadedFile(
        id=file_id,
        original_name=display_name,
        stored_name=stored_name,
        file_type=file_type,
        size_bytes=len(content),
        **metadata,
    )
    db.add(record)
    db.commit()
    db.refresh(record)
    return record


def load_sample_sales_file(db: Session) -> UploadedFile:
    """Copy the real bundled sales_sample.csv into uploads for instant demo testing."""
    source = settings.sample_dir / "sales_sample.csv"
    if not source.exists():
        raise HTTPException(status_code=404, detail="Sample sales dataset is missing.")

    file_id = str(uuid.uuid4())
    stored_name = f"{file_id}.csv"
    destination = resolve_uploaded_path(stored_name)
    shutil.copyfile(source, destination)

    metadata = _extract_file_metadata(destination, "csv")
    record = UploadedFile(
        id=file_id,
        original_name="sales_sample.csv",
        stored_name=stored_name,
        file_type="csv",
        size_bytes=destination.stat().st_size,
        **metadata,
    )
    db.add(record)
    db.commit()
    db.refresh(record)
    return record


def cleanup_orphaned_temp_files(db: Session) -> dict[str, int]:
    """Remove temporary upload files on disk that are no longer tracked in SQLite."""
    known = {row[0] for row in db.query(UploadedFile.stored_name).all()}
    removed = 0
    for path in settings.upload_dir.iterdir():
        if path.is_file() and path.name not in known:
            path.unlink(missing_ok=True)
            removed += 1
    return {"removed_orphan_files": removed}
