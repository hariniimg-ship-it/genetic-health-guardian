from pathlib import Path
import joblib
ROOT=Path(__file__).resolve().parents[2]
model=joblib.load(ROOT/'ml/models/random_forest_pipeline.joblib')
def predict(row): return float(model.predict_proba([row])[0,1])
