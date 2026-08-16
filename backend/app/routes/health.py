from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.db.session import get_db
from app.core.security import current_user
from app.models import User, HealthProfile
from app.schemas.health import HealthInput
router=APIRouter(tags=["health"])
def profile_dict(p): return {"age":p.age,"bmi":p.bmi,"exercise_days":p.exercise_days,"sleep_hours":p.sleep_hours,"stress_level":p.stress_level,"smoking":p.smoking,"alcohol":p.alcohol,"diet_quality":p.diet_quality,"family_history":p.family_history or {"father":0,"mother":0,"siblings":0,"grandparents":0}}
@router.get("/profile")
def get_profile(user:User=Depends(current_user),db:Session=Depends(get_db)): return profile_dict(db.query(HealthProfile).filter_by(user_id=user.id).first())
@router.put("/profile")
def update_profile(data:HealthInput,user:User=Depends(current_user),db:Session=Depends(get_db)):
    p=db.query(HealthProfile).filter_by(user_id=user.id).first(); vals=data.model_dump(); fh=vals.pop("family_history"); vals["family_history"]=fh
    for k,v in vals.items(): setattr(p,k,v)
    p.family_history_score=sum(fh.values()); db.commit(); return profile_dict(p)
@router.get("/health")
def health(db:Session=Depends(get_db)): return {"status":"ok","database":"connected"}
