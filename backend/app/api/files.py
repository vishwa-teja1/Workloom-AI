"""File upload, listing, preview, deletion, and sample-data API routes."""

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile
from sqlalchemy.orm import Session

from app.database.models import UploadedFile
from app.database.session import get_db
from app.schemas.files import FileListResponse, FileResponse
from app.services.file_service import (
    load_sample_sales_file,
    resolve_uploaded_path,
    save_uploaded_file,
)

router = APIRouter(prefix="/files", tags=["Files"])


@router.post("/upload", response_model=FileResponse, status_code=201)
async def upload_file(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
) -> UploadedFile:
    """Validate and upload a CSV, XLSX, XLS, or PDF file."""
    return await save_uploaded_file(file, db)


@router.post("/sample/sales", response_model=FileResponse, status_code=201)
def create_sample_sales_file(db: Session = Depends(get_db)) -> UploadedFile:
    """Load the bundled real sales_sample.csv dataset for instant demo testing."""
    return load_sample_sales_file(db)


@router.get("", response_model=FileListResponse)
def list_files(db: Session = Depends(get_db)) -> FileListResponse:
    rows = db.query(UploadedFile).order_by(UploadedFile.created_at.desc()).all()
    return FileListResponse(files=[FileResponse.model_validate(r) for r in rows])


@router.get("/{file_id}", response_model=FileResponse)
def get_file(file_id: str, db: Session = Depends(get_db)) -> UploadedFile:
    record = db.query(UploadedFile).filter(UploadedFile.id == file_id).first()
    if record is None:
        raise HTTPException(status_code=404, detail="File not found.")
    return record


@router.delete("/{file_id}", status_code=204)
def delete_file(file_id: str, db: Session = Depends(get_db)) -> None:
    record = db.query(UploadedFile).filter(UploadedFile.id == file_id).first()
    if record is None:
        raise HTTPException(status_code=404, detail="File not found.")
    path = resolve_uploaded_path(record.stored_name)
    path.unlink(missing_ok=True)
    db.delete(record)
    db.commit()
