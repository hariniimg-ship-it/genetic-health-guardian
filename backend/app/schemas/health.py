from pydantic import BaseModel, Field
class FamilyHistory(BaseModel):
    father: int = Field(0, ge=0, le=1); mother: int = Field(0, ge=0, le=1); siblings: int = Field(0, ge=0, le=1); grandparents: int = Field(0, ge=0, le=1)
class HealthInput(BaseModel):
    age: int = Field(30, ge=1, le=120); bmi: float = Field(22, ge=10, le=70); exercise_days: int = Field(3, ge=0, le=7); sleep_hours: float = Field(7, ge=0, le=16); stress_level: int = Field(3, ge=1, le=5); smoking: bool = False; alcohol: bool = False; diet_quality: int = Field(3, ge=1, le=5); family_history: FamilyHistory = FamilyHistory()
class PredictionResponse(BaseModel): risk_probability: float; risk_label: str; health_score: float; disease_name: str; explanation: list[dict]
class WhatIfRequest(BaseModel): current: HealthInput; changes: HealthInput
