from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.db.session import get_db
from app.models import User, DoctorProfile, HealthProfile
from app.schemas.auth import RegisterRequest, LoginRequest, Token
from app.core.security import hash_password, verify_password, create_token
router=APIRouter(prefix="/auth",tags=["auth"])
@router.post("/register",response_model=Token)
def register(req:RegisterRequest,db:Session=Depends(get_db)):
    if db.query(User).filter_by(email=req.email).first(): raise HTTPException(409,"Email already registered")
    u=User(email=req.email,password_hash=hash_password(req.password),full_name=req.full_name,role=req.role); db.add(u); db.flush()
    db.add(HealthProfile(user_id=u.id))
    if req.role=="doctor":
        if not req.license_number or not req.specialization: raise HTTPException(422,"Doctor license number and specialization are required")
        db.add(DoctorProfile(user_id=u.id,license_number=req.license_number,specialization=req.specialization))
    db.commit(); return Token(access_token=create_token(u),role=u.role)
@router.post("/login",response_model=Token)
def login(req:LoginRequest,db:Session=Depends(get_db)):
    u=db.query(User).filter_by(email=req.email).first()
    if not u or not verify_password(req.password,u.password_hash): raise HTTPException(401,"Invalid email or password")
    return Token(access_token=create_token(u),role=u.role)
