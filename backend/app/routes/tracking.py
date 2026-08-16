from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.db.session import get_db
from app.core.security import current_user
from app.models import User, DailyTracking

router=APIRouter(prefix="/tracking",tags=["tracking"])

def out(r):
    return {"id":r.id,"date":r.date,"sleep_hours":r.sleep_hours,"water_glasses":r.water_glasses,"steps":r.steps,"mood":r.mood,"stress":r.stress,"exercise_completed":r.exercise_completed,"habits":r.habits or {}}

@router.get("")
def list_tracking(user:User=Depends(current_user),db:Session=Depends(get_db)):
    rows=db.query(DailyTracking).filter_by(user_id=user.id).order_by(DailyTracking.date.desc()).limit(31).all()
    return [out(r) for r in rows]

@router.post("")
def save_tracking(data:dict,user:User=Depends(current_user),db:Session=Depends(get_db)):
    date=str(data.get("date",""))
    row=db.query(DailyTracking).filter_by(user_id=user.id,date=date).first()
    if not row:
        row=DailyTracking(user_id=user.id,date=date); db.add(row)
    for key in ["sleep_hours","water_glasses","steps","mood","stress","exercise_completed","habits"]:
        if key in data: setattr(row,key,data[key])
    db.commit(); db.refresh(row)
    return out(row)
