from datetime import datetime, timedelta, timezone
from jose import jwt, JWTError
from pwdlib import PasswordHash
from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.orm import Session
from app.core.config import settings
from app.db.session import get_db
from app.models import User
password_hash = PasswordHash.recommended()
oauth2 = OAuth2PasswordBearer(tokenUrl="/auth/login")

def hash_password(p): return password_hash.hash(p)
def verify_password(p, h): return password_hash.verify(p, h)
def create_token(user):
    exp=datetime.now(timezone.utc)+timedelta(minutes=settings.access_token_minutes)
    return jwt.encode({"sub":str(user.id),"role":user.role,"exp":exp},settings.jwt_secret,algorithm=settings.jwt_algorithm)
def current_user(token=Depends(oauth2), db: Session=Depends(get_db)):
    try: uid=jwt.decode(token,settings.jwt_secret,algorithms=[settings.jwt_algorithm]).get("sub")
    except JWTError: raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid or expired token")
    user=db.get(User,int(uid))
    if not user: raise HTTPException(status_code=401, detail="User not found")
    return user
def require_role(role):
    def dep(user=Depends(current_user)):
        if user.role != role: raise HTTPException(status_code=403, detail="Insufficient permissions")
        return user
    return dep
