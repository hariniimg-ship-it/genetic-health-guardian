from datetime import datetime
from sqlalchemy import Integer, String, DateTime, ForeignKey, Text, JSON, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.db.session import Base

class MedicalRecord(Base):
    __tablename__ = "medical_records"
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    filename: Mapped[str] = mapped_column(String(255))
    extracted_text: Mapped[str] = mapped_column(Text, default="")
    summary: Mapped[dict] = mapped_column(JSON, default=dict)
    uploaded_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)

class DailyTracking(Base):
    __tablename__ = "daily_tracking"
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    date: Mapped[str] = mapped_column(String(10), index=True)
    sleep_hours: Mapped[float] = mapped_column(default=7.0)
    water_glasses: Mapped[int] = mapped_column(default=6)
    steps: Mapped[int] = mapped_column(default=0)
    mood: Mapped[int] = mapped_column(default=3)
    stress: Mapped[int] = mapped_column(default=3)
    exercise_completed: Mapped[bool] = mapped_column(default=False)
    habits: Mapped[dict] = mapped_column(JSON, default=dict)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
    __table_args__ = (UniqueConstraint("user_id", "date", name="uq_daily_tracking_user_date"),)
