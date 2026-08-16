from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import settings
from app.db.session import Base, engine
from app.models import *

from app.routes import (
    auth,
    health,
    predict,
    doctors,
    medical_records,
    tracking,
    care,
)

app = FastAPI(
    title=settings.app_name,
    version="1.0.0",
    description="Preventive hereditary-risk awareness platform; not a diagnostic device.",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        x.strip()
        for x in settings.cors_origins.split(",")
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

Base.metadata.create_all(bind=engine)

app.include_router(auth.router)
app.include_router(health.router)
app.include_router(predict.router)
app.include_router(doctors.router)
app.include_router(medical_records.router)
app.include_router(tracking.router)
app.include_router(care.router)