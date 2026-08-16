import json
import joblib
import pandas as pd
from pathlib import Path


class MLService:
    def __init__(self):
        self.pipeline = None
        self.metadata = {}

        # genetic_health_project_upgrade/
        project_root = Path(__file__).resolve().parents[3]

        self.model_path = (
            project_root
            / "ml"
            / "models"
            / "random_forest_pipeline.joblib"
        )

        self.metadata_path = (
            project_root
            / "ml"
            / "models"
            / "model_metadata.json"
        )

        self.load()

    def load(self):
        try:
            if self.model_path.exists():
                self.pipeline = joblib.load(self.model_path)
                print("PIPELINE LOADED: True")
            else:
                print("PIPELINE LOADED: False")
                print("MODEL PATH:", self.model_path)

            if self.metadata_path.exists():
                try:
                    self.metadata = json.loads(
                        self.metadata_path.read_text(encoding="utf-8")
                    )
                except Exception:
                    self.metadata = {}

        except Exception as e:
            print("MODEL LOAD ERROR:", e)
            self.pipeline = None

    def predict(self, payload):
        if self.pipeline is None:
            raise RuntimeError("ML model could not be loaded.")

        features = {
            "age": payload["age"],
            "bmi": payload["bmi"],
            "exercise_days": payload["exercise_days"],
            "sleep_hours": payload["sleep_hours"],
            "stress_level": payload["stress_level"],
            "smoking": payload["smoking"],
            "alcohol": payload["alcohol"],
            "diet_quality": payload["diet_quality"],
            "family_history_score": payload["family_history_score"],
        }

        df = pd.DataFrame([features])

        # Prediction
        prediction = self.pipeline.predict(df)[0]
        prediction = int(prediction)

        # Probability
        probability = None

        try:
            if hasattr(self.pipeline, "predict_proba"):
                probabilities = self.pipeline.predict_proba(df)

                # Some sklearn models return a list
                if isinstance(probabilities, list):
                    probabilities = probabilities[0]

                probabilities = probabilities[0]

                if len(probabilities) >= 2:
                    probability = float(probabilities[1])
                else:
                    probability = float(probabilities[0])
        except Exception as e:
            print("PREDICT_PROBA WARNING:", e)

        if probability is None:
            probability = 1.0 if prediction == 1 else 0.0

        label = "higher risk" if prediction == 1 else "lower risk"

        # Health score
        health_score = round(
            max(0.0, min(100.0, (1.0 - probability) * 100.0)),
            1
        )

        # Explanation
        explanation = [
            {
                "feature": "age",
                "value": payload["age"],
                "message": "Age is considered in the risk assessment."
            },
            {
                "feature": "bmi",
                "value": payload["bmi"],
                "message": "BMI is considered in the risk assessment."
            },
            {
                "feature": "exercise_days",
                "value": payload["exercise_days"],
                "message": "Physical activity is considered in the assessment."
            },
            {
                "feature": "sleep_hours",
                "value": payload["sleep_hours"],
                "message": "Sleep duration is considered in the assessment."
            },
            {
                "feature": "stress_level",
                "value": payload["stress_level"],
                "message": "Stress level is considered in the assessment."
            },
            {
                "feature": "smoking",
                "value": payload["smoking"],
                "message": "Smoking status is considered in the assessment."
            },
            {
                "feature": "alcohol",
                "value": payload["alcohol"],
                "message": "Alcohol use is considered in the assessment."
            },
            {
                "feature": "diet_quality",
                "value": payload["diet_quality"],
                "message": "Diet quality is considered in the assessment."
            },
            {
                "feature": "family_history_score",
                "value": payload["family_history_score"],
                "message": "Family history is considered in the assessment."
            }
        ]

        return {
            "risk_probability": probability,
            "risk_label": label,
            "health_score": health_score,
            "explanation": explanation,
            "prediction": prediction
        }

    def recommend(self, payload):
        result = self.predict(payload)

        if result["prediction"] == 1:
            return [
                "Consider discussing your risk factors with a healthcare professional.",
                "Aim for regular physical activity.",
                "Maintain a balanced diet.",
                "Prioritize adequate sleep.",
                "Monitor stress levels."
            ]

        return [
            "Continue maintaining a balanced lifestyle.",
            "Keep exercising regularly.",
            "Maintain healthy sleep habits.",
            "Continue exercising regularly.",
            "Continue monitoring your health factors."
        ]

    def explain(self, payload):
        return self.predict(payload)["explanation"]


ml_service = MLService()


def recommendations(payload):
    return ml_service.recommend(payload)