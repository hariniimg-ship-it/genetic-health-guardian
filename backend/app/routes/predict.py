from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.core.security import current_user
from app.models import User, Prediction
from app.schemas.health import (
    HealthInput,
    PredictionResponse,
    WhatIfRequest,
)
from app.services.ml_service import ml_service, recommendations


router = APIRouter(tags=["ml"])


# ============================================================
# CONVERT HEALTH DATA TO DICTIONARY
# ============================================================

def dct(data):
    """
    Convert Pydantic model to dictionary and calculate
    family history score.
    """

    d = data.model_dump()

    family_history = d.get("family_history") or {}

    d["family_history_score"] = sum(
        int(v or 0)
        for v in family_history.values()
    )

    return d


# ============================================================
# WHAT-IF PROFILE MERGER
# ============================================================

def merge_what_if(current: dict, changes: dict) -> dict:
    """
    Creates a complete simulated health profile.

    The user's existing information is preserved.
    Only the values changed in the What-if simulator
    are replaced.

    Example:

    Current:
        exercise_days = 2
        sleep_hours = 5
        stress_level = 4
        diet_quality = 2

    What-if:
        exercise_days = 6
        sleep_hours = 8
        stress_level = 1
        diet_quality = 5

    Simulated profile contains:
        all original patient data
        +
        the four changed lifestyle values
    """

    simulated = current.copy()

    for key, value in changes.items():

        # Ignore None values
        if value is not None:
            simulated[key] = value

    # Recalculate family history score
    family_history = simulated.get("family_history") or {}

    simulated["family_history_score"] = sum(
        int(v or 0)
        for v in family_history.values()
    )

    return simulated


# ============================================================
# NORMAL PREDICTION
# ============================================================

@router.post(
    "/predict",
    response_model=PredictionResponse
)
def predict(
    data: HealthInput,
    user: User = Depends(current_user),
    db: Session = Depends(get_db),
):

    payload = dct(data)

    try:

        result = ml_service.predict(payload)

        probability = float(
            result.get(
                "risk_probability",
                0.0
            )
        )

        label = result.get(
            "risk_label",
            "lower risk"
        )

        health_score = float(
            result.get(
                "health_score",
                100.0
            )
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

        print(
            "PREDICT ERROR:",
            repr(e)
        )

        raise HTTPException(
            status_code=500,
            detail=(
                "Prediction failed: "
                f"{str(e)}"
            )
        )


    # --------------------------------------------------------
    # SAVE PREDICTION
    # --------------------------------------------------------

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

        db.refresh(prediction_record)

    except Exception as e:

        db.rollback()

        print(
            "DATABASE SAVE ERROR:",
            repr(e)
        )

        raise HTTPException(
            status_code=500,
            detail=(
                "Could not save prediction: "
                f"{str(e)}"
            )
        )


    return PredictionResponse(
        risk_probability=round(
            probability,
            4
        ),
        risk_label=label,
        health_score=health_score,
        disease_name="Hereditary disease risk",
        explanation=explanation
    )


# ============================================================
# RECOMMENDATIONS
# ============================================================

@router.post("/recommendations")
def rec(
    data: HealthInput,
    user: User = Depends(current_user),
):

    try:

        return {
            "recommendations":
                recommendations(
                    dct(data)
                )
        }

    except Exception as e:

        raise HTTPException(
            status_code=500,
            detail=str(e)
        )


# ============================================================
# SHAP EXPLANATION
# ============================================================

@router.post("/explain")
def explain(
    data: HealthInput,
    user: User = Depends(current_user),
):

    try:

        return {
            "features":
                ml_service.explain(
                    dct(data)
                )
        }

    except Exception as e:

        raise HTTPException(
            status_code=500,
            detail=str(e)
        )


# ============================================================
# WHAT-IF HEALTH SIMULATOR
# ============================================================

@router.post("/what-if")
def whatif(
    req: WhatIfRequest,
    user: User = Depends(current_user),
):

    try:

        # ----------------------------------------------------
        # CURRENT PATIENT PROFILE
        # ----------------------------------------------------

        current = dct(
            req.current
        )


        # ----------------------------------------------------
        # VALUES ENTERED IN WHAT-IF SIMULATOR
        # ----------------------------------------------------

        changes = dct(
            req.changes
        )


        # ----------------------------------------------------
        # IMPORTANT:
        #
        # Merge the What-if values into the COMPLETE
        # patient profile.
        # ----------------------------------------------------

        simulated = merge_what_if(
            current,
            changes
        )


        # ----------------------------------------------------
        # DEBUG INFORMATION
        # ----------------------------------------------------

        print("\n")
        print("======================================")
        print("WHAT-IF HEALTH SIMULATOR")
        print("======================================")

        print("CURRENT PROFILE:")
        print(current)

        print("\nWHAT-IF CHANGES:")
        print(changes)

        print("\nFINAL SIMULATED PROFILE:")
        print(simulated)

        print("======================================")
        print("\n")


        # ----------------------------------------------------
        # CURRENT MODEL PREDICTION
        # ----------------------------------------------------

        current_result = (
            ml_service.predict(
                current
            )
        )


        # ----------------------------------------------------
        # SIMULATED MODEL PREDICTION
        # ----------------------------------------------------

        simulated_result = (
            ml_service.predict(
                simulated
            )
        )


        # ----------------------------------------------------
        # CURRENT VALUES
        # ----------------------------------------------------

        current_probability = float(
            current_result.get(
                "risk_probability",
                0.0
            )
        )

        current_label = (
            current_result.get(
                "risk_label",
                "lower risk"
            )
        )

        current_score = float(
            current_result.get(
                "health_score",
                100.0
            )
        )


        # ----------------------------------------------------
        # WHAT-IF VALUES
        # ----------------------------------------------------

        simulated_probability = float(
            simulated_result.get(
                "risk_probability",
                0.0
            )
        )

        simulated_label = (
            simulated_result.get(
                "risk_label",
                "lower risk"
            )
        )

        simulated_score = float(
            simulated_result.get(
                "health_score",
                100.0
            )
        )


        # ----------------------------------------------------
        # CALCULATE CHANGES
        # ----------------------------------------------------

        risk_reduction = (
            current_probability
            - simulated_probability
        )

        score_change = (
            simulated_score
            - current_score
        )


        # ----------------------------------------------------
        # RETURN RESULT
        # ----------------------------------------------------

        return {

            "current": {

                "risk_probability":
                    round(
                        current_probability,
                        4
                    ),

                "risk_label":
                    current_label,

                "health_score":
                    round(
                        current_score,
                        1
                    ),
            },


            "simulated": {

                "risk_probability":
                    round(
                        simulated_probability,
                        4
                    ),

                "risk_label":
                    simulated_label,

                "health_score":
                    round(
                        simulated_score,
                        1
                    ),
            },


            # Positive number means estimated
            # risk decreased.

            "risk_reduction":
                round(
                    risk_reduction,
                    4
                ),


            # Positive number means health
            # score improved.

            "score_change":
                round(
                    score_change,
                    1
                ),


            # Send the changed values back so
            # frontend can verify them.

            "changed_values": {

                "exercise_days":
                    simulated.get(
                        "exercise_days"
                    ),

                "sleep_hours":
                    simulated.get(
                        "sleep_hours"
                    ),

                "stress_level":
                    simulated.get(
                        "stress_level"
                    ),

                "diet_quality":
                    simulated.get(
                        "diet_quality"
                    ),
            },
        }


    except RuntimeError as e:

        raise HTTPException(
            status_code=503,
            detail=str(e)
        )


    except Exception as e:

        print(
            "WHAT-IF ERROR:",
            repr(e)
        )

        raise HTTPException(
            status_code=500,
            detail=(
                "What-if simulation failed: "
                f"{str(e)}"
            )
        )


# ============================================================
# PREDICTION HISTORY
# ============================================================

@router.get("/history")
def history(
    user: User = Depends(current_user),
    db: Session = Depends(get_db),
):

    rows = (
        db.query(Prediction)
        .filter_by(
            user_id=user.id
        )
        .order_by(
            Prediction.created_at.desc()
        )
        .limit(20)
        .all()
    )


    return [

        {

            "id": r.id,

            "risk_probability":
                r.risk_probability,

            "risk_label":
                r.risk_label,

            "health_score":
                r.health_score,

            "created_at":
                r.created_at.isoformat(),
        }

        for r in rows
    ]