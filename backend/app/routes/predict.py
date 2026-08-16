from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.core.security import current_user
from app.models import User, Prediction
from app.schemas.health import (
    HealthInput,
    PredictionResponse,
    WhatIfRequest
)
from app.services.ml_service import ml_service, recommendations


router = APIRouter(tags=["ml"])


def dct(data):
    d = data.model_dump()

    family_history = d.get("family_history", {})

    d["family_history_score"] = sum(
        int(v or 0)
        for v in family_history.values()
    )

    return d


@router.post("/predict", response_model=PredictionResponse)
def predict(
    data: HealthInput,
    user: User = Depends(current_user),
    db: Session = Depends(get_db)
):
    payload = dct(data)

    try:
        result = ml_service.predict(payload)

        probability = float(
            result.get("risk_probability", 0.0)
        )

        label = result.get(
            "risk_label",
            "lower risk"
        )

        health_score = float(
            result.get("health_score", 100.0)
        )

        explanation = result.get(
            "explanation",
            []
        )

    except RuntimeError as e:
        raise HTTPException(
            status_code=503,
            detail=str(e)
        )

    except Exception as e:
        print("PREDICT ERROR:", repr(e))

        raise HTTPException(
            status_code=500,
            detail=f"Prediction failed: {str(e)}"
        )

    try:
        prediction_record = Prediction(
            user_id=user.id,
            risk_probability=probability,
            risk_label=label,
            health_score=health_score,
            input_data=payload,
            explanation={
                "features": explanation
            }
        )

        db.add(prediction_record)
        db.commit()

    except Exception as e:
        db.rollback()

        print("DATABASE SAVE ERROR:", repr(e))

        raise HTTPException(
            status_code=500,
            detail=f"Could not save prediction: {str(e)}"
        )

    return PredictionResponse(
        risk_probability=round(probability, 4),
        risk_label=label,
        health_score=health_score,
        disease_name="Hereditary disease risk",
        explanation=explanation
    )


@router.post("/recommendations")
def rec(
    data: HealthInput,
    user: User = Depends(current_user)
):
    try:
        return {
            "recommendations": recommendations(
                dct(data)
            )
        }
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=str(e)
        )


@router.post("/explain")
def explain(
    data: HealthInput,
    user: User = Depends(current_user)
):
    try:
        return {
            "features": ml_service.explain(
                dct(data)
            )
        }
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=str(e)
        )


@router.post("/what-if")
def whatif(
    req: WhatIfRequest,
    user: User = Depends(current_user)
):
    current = dct(req.current)
    changes = dct(req.changes)

    try:
        r1 = ml_service.predict(current)
        r2 = ml_service.predict(changes)

        p1 = float(r1["risk_probability"])
        l1 = r1["risk_label"]
        s1 = float(r1["health_score"])

        p2 = float(r2["risk_probability"])
        l2 = r2["risk_label"]
        s2 = float(r2["health_score"])

    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=str(e)
        )

    return {
        "current": {
            "risk_probability": p1,
            "risk_label": l1,
            "health_score": s1
        },
        "simulated": {
            "risk_probability": p2,
            "risk_label": l2,
            "health_score": s2
        },
        "risk_reduction": round(
            p1 - p2,
            4
        ),
        "score_change": round(
            s2 - s1,
            1
        )
    }


@router.get("/history")
def history(
    user: User = Depends(current_user),
    db: Session = Depends(get_db)
):
    rows = (
        db.query(Prediction)
        .filter_by(user_id=user.id)
        .order_by(
            Prediction.created_at.desc()
        )
        .limit(20)
        .all()
    )

    return [
        {
            "id": r.id,
            "risk_probability": r.risk_probability,
            "risk_label": r.risk_label,
            "health_score": r.health_score,
            "created_at": r.created_at.isoformat()
        }
        for r in rows
    ]