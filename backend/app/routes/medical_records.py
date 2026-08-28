from fastapi import APIRouter, Depends, File, UploadFile, HTTPException
from sqlalchemy.orm import Session
from pypdf import PdfReader
import io

from app.db.session import get_db
from app.core.security import current_user
from app.models import User, MedicalRecord
from app.services.medical_records import parse_medical_text


router = APIRouter(
    prefix="/medical-records",
    tags=["medical-records"],
)

MAX_FILE_SIZE = 10 * 1024 * 1024  # 10 MB


@router.post("/upload")
async def upload_medical_record(
    file: UploadFile = File(...),
    user: User = Depends(current_user),
    db: Session = Depends(get_db),
):
    # Check filename
    filename = file.filename or "medical_record.pdf"

    if not filename.lower().endswith(".pdf"):
        raise HTTPException(
            status_code=415,
            detail="Please upload a PDF medical record.",
        )

    # Check content type
    allowed_types = {
        "application/pdf",
        "application/x-pdf",
        "application/octet-stream",
    }

    if file.content_type not in allowed_types:
        raise HTTPException(
            status_code=415,
            detail="Please upload a PDF medical record.",
        )

    # Read file
    try:
        data = await file.read()
    except Exception as exc:
        raise HTTPException(
            status_code=400,
            detail=f"Could not read uploaded file: {exc}",
        )

    # Empty file
    if not data:
        raise HTTPException(
            status_code=400,
            detail="The uploaded PDF is empty.",
        )

    # File size
    if len(data) > MAX_FILE_SIZE:
        raise HTTPException(
            status_code=413,
            detail="PDF must be 10 MB or smaller.",
        )

    # Extract PDF text
    try:
        reader = PdfReader(
            io.BytesIO(data)
        )

        if reader.is_encrypted:
            raise HTTPException(
                status_code=422,
                detail=(
                    "This PDF is password protected. "
                    "Please upload an unlocked PDF."
                ),
            )

        pages = []

        for page in reader.pages:
            page_text = page.extract_text() or ""

            if page_text.strip():
                pages.append(page_text)

        text = "\n\n".join(pages)

    except HTTPException:
        raise

    except Exception as exc:
        raise HTTPException(
            status_code=422,
            detail=f"Could not read this PDF: {exc}",
        )

    # No readable text
    if not text.strip():
        raise HTTPException(
            status_code=422,
            detail=(
                "No readable text was found in this PDF. "
                "Scanned or image-only PDFs need OCR before upload."
            ),
        )

    # Limit stored text
    extracted_text = text[:100000]

    # Parse medical information
    try:
        summary = parse_medical_text(
            extracted_text
        )

    except Exception as exc:
        raise HTTPException(
            status_code=500,
            detail=(
                "The PDF was readable, but its medical "
                f"information could not be processed: {exc}"
            ),
        )

    # Save to database
    try:
        row = MedicalRecord(
            user_id=user.id,
            filename=filename,
            extracted_text=extracted_text,
            summary=summary,
        )

        db.add(row)
        db.commit()
        db.refresh(row)

    except Exception as exc:
        db.rollback()

        raise HTTPException(
            status_code=500,
            detail=f"Could not save medical record: {exc}",
        )

    # Return uploaded record
    return {
        "id": row.id,
        "filename": row.filename,
        "uploaded_at": row.uploaded_at.isoformat(),
        "summary": summary,
    }


@router.get("")
def list_medical_records(
    user: User = Depends(current_user),
    db: Session = Depends(get_db),
):
    rows = (
        db.query(MedicalRecord)
        .filter(
            MedicalRecord.user_id == user.id
        )
        .order_by(
            MedicalRecord.uploaded_at.desc()
        )
        .all()
    )

    return [
        {
            "id": r.id,
            "filename": r.filename,
            "uploaded_at": r.uploaded_at.isoformat(),
            "summary": r.summary,
        }
        for r in rows
    ]


@router.get("/{record_id}")
def get_medical_record(
    record_id: int,
    user: User = Depends(current_user),
    db: Session = Depends(get_db),
):
    row = (
        db.query(MedicalRecord)
        .filter(
            MedicalRecord.id == record_id,
            MedicalRecord.user_id == user.id,
        )
        .first()
    )

    if not row:
        raise HTTPException(
            status_code=404,
            detail="Medical record not found",
        )

    return {
        "id": row.id,
        "filename": row.filename,
        "uploaded_at": row.uploaded_at.isoformat(),
        "summary": row.summary,
        "extracted_text": row.extracted_text,
    }