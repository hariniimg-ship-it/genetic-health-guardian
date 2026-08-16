from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.db.session import get_db
from app.core.security import current_user, require_role
from app.models import User, DoctorProfile
router=APIRouter(prefix="/doctors",tags=["doctors"])
@router.get("")
def doctors(user:User=Depends(current_user),db:Session=Depends(get_db)):
    rows=db.query(DoctorProfile).filter(DoctorProfile.verification_status=="verified").all()
    return [{"id":r.id,"name":r.user.full_name,"specialization":r.specialization,"verification_status":r.verification_status} for r in rows]
@router.get("/me")
def doctor_me(user:User=Depends(require_role("doctor")),db:Session=Depends(get_db)):
    r=db.query(DoctorProfile).filter_by(user_id=user.id).first(); return {"license_number":r.license_number,"specialization":r.specialization,"verification_status":r.verification_status,"verification_notes":r.verification_notes}
@router.post("/{doctor_id}/verify")
def verify_doctor(doctor_id:int,user:User=Depends(require_role("doctor")),db:Session=Depends(get_db)):
    # Demo workflow: a doctor cannot self-verify another doctor. Production deployment should call the authorized medical-registry integration.
    raise HTTPException(403,"Verification must be performed by an authorized registry/admin workflow")
