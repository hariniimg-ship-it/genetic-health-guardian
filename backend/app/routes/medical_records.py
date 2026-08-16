from fastapi import APIRouter, Depends, File, UploadFile, HTTPException
from sqlalchemy.orm import Session
from pypdf import PdfReader
from app.db.session import get_db
from app.core.security import current_user
from app.models import User, MedicalRecord
from app.services.medical_records import parse_medical_text

router = APIRouter(prefix="/medical-records", tags=["medical-records"])


@router.post("/upload")
def upload_medical_record(
    file: UploadFile = File(...),
    user: User = Depends(current_user),
    db: Session = Depends(get_db),
):
    if file.content_type != "application/pdf":
        raise HTTPException(
            status_code=415,
            detail="Please upload a PDF medical record.",
        )

    data = file.file.read()

    if len(data) > 10 * 1024 * 1024:
        raise HTTPException(
            status_code=413,
            detail="PDF must be 10 MB or smaller.",
        )

    try:
        import io

        reader = PdfReader(io.BytesIO(data))
        text = "\n".join(
            (page.extract_text() or "")
            for page in reader.pages
        )

    except Exception as exc:
        raise HTTPException(
            status_code=422,
            detail=f"Could not read this PDF: {exc}",
        )

    if not text.strip():
        raise HTTPException(
            status_code=422,
            detail="No readable text was found. Scanned PDFs need OCR before upload.",
        )

    summary = parse_medical_text(text)

    row = MedicalRecord(
        user_id=user.id,
        filename=file.filename or "medical_record.pdf",
        extracted_text=text[:100000],
        summary=summary,
    )

    db.add(row)
    db.commit()
    db.refresh(row)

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
        .filter_by(user_id=user.id)
        .order_by(MedicalRecord.uploaded_at.desc())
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
        .filter_by(id=record_id, user_id=user.id)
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