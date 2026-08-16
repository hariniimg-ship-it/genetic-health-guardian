from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from backend.app.services.ml_service import ml_service

def test_model_exists_and_predicts():
    assert ml_service.pipeline is not None
    d={'age':30,'bmi':22,'exercise_days':3,'sleep_hours':7,'stress_level':2,'smoking':False,'alcohol':False,'diet_quality':4,'family_history':{'father':0,'mother':0,'siblings':0,'grandparents':0},'family_history_score':0}
    p,label,score,exp=ml_service.predict(d)
    assert 0<=p<=1 and 0<=score<=100 and label and exp
