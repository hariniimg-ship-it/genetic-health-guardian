from datetime import datetime
from sqlalchemy import String, Integer, Float, Boolean, DateTime, ForeignKey, Text, JSON
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.db.session import Base

class User(Base):
    __tablename__ = "users"
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True)
    password_hash: Mapped[str] = mapped_column(String(255))
    role: Mapped[str] = mapped_column(String(20), default="patient", index=True)
    full_name: Mapped[str] = mapped_column(String(120))
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
    profile: Mapped["HealthProfile|None"] = relationship(back_populates="user", uselist=False, cascade="all, delete-orphan")
    predictions: Mapped[list["Prediction"]] = relationship(back_populates="user", cascade="all, delete-orphan")
    doctor: Mapped["DoctorProfile|None"] = relationship(back_populates="user", uselist=False, cascade="all, delete-orphan")

class HealthProfile(Base):
    __tablename__ = "health_profiles"
    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), unique=True)
    age: Mapped[int] = mapped_column(Integer, default=30)
    bmi: Mapped[float] = mapped_column(Float, default=22.0)
    exercise_days: Mapped[int] = mapped_column(Integer, default=3)
    sleep_hours: Mapped[float] = mapped_column(Float, default=7.0)
    stress_level: Mapped[int] = mapped_column(Integer, default=3)
    smoking: Mapped[bool] = mapped_column(Boolean, default=False)
    alcohol: Mapped[bool] = mapped_column(Boolean, default=False)
    diet_quality: Mapped[int] = mapped_column(Integer, default=3)
    family_history_score: Mapped[int] = mapped_column(Integer, default=0)
    family_history: Mapped[dict] = mapped_column(JSON, default=dict)
    user: Mapped[User] = relationship(back_populates="profile")

class Prediction(Base):
    __tablename__ = "predictions"
    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    risk_probability: Mapped[float] = mapped_column(Float)
    risk_label: Mapped[str] = mapped_column(String(30))
    health_score: Mapped[float] = mapped_column(Float)
    disease_name: Mapped[str] = mapped_column(String(120), default="Hereditary disease risk")
    input_data: Mapped[dict] = mapped_column(JSON)
    explanation: Mapped[dict] = mapped_column(JSON, default=dict)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
    user: Mapped[User] = relationship(back_populates="predictions")

class DoctorProfile(Base):
    __tablename__ = "doctor_profiles"
    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), unique=True)
    license_number: Mapped[str] = mapped_column(String(100), unique=True, index=True)
    specialization: Mapped[str] = mapped_column(String(120))
    verification_status: Mapped[str] = mapped_column(String(30), default="pending")
    verification_notes: Mapped[str] = mapped_column(Text, default="")
    user: Mapped[User] = relationship(back_populates="doctor")
