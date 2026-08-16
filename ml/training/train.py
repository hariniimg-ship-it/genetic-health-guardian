from pathlib import Path
import json, joblib, pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.pipeline import Pipeline
from sklearn.impute import SimpleImputer
from sklearn.preprocessing import StandardScaler
from sklearn.ensemble import RandomForestClassifier
from sklearn.model_selection import train_test_split
from sklearn.metrics import accuracy_score,precision_score,recall_score,f1_score,roc_auc_score,confusion_matrix
ROOT=Path(__file__).resolve().parents[2]; DATA=ROOT/'ml/dataset/demo_health_risk.csv'; OUT=ROOT/'ml/models'; OUT.mkdir(exist_ok=True)
FEATURES=['age','bmi','exercise_days','sleep_hours','stress_level','smoking','alcohol','diet_quality','family_history_score']
df=pd.read_csv(DATA).drop_duplicates(); df=df[FEATURES+['target']].dropna(); X=df[FEATURES]; y=df.target
Xtr,Xte,ytr,yte=train_test_split(X,y,test_size=.2,stratify=y,random_state=42)
num=Pipeline([('imputer',SimpleImputer(strategy='median')),('scaler',StandardScaler())])
pre=ColumnTransformer([('num',num,FEATURES)])
model=RandomForestClassifier(n_estimators=300,max_depth=8,min_samples_leaf=3,class_weight='balanced',random_state=42,n_jobs=-1)
pipe=Pipeline([('preprocessor',pre),('model',model)]); pipe.fit(Xtr,ytr); pred=pipe.predict(Xte); proba=pipe.predict_proba(Xte)[:,1]
metrics={'accuracy':accuracy_score(yte,pred),'precision':precision_score(yte,pred),'recall':recall_score(yte,pred),'f1':f1_score(yte,pred),'roc_auc':roc_auc_score(yte,proba),'confusion_matrix':confusion_matrix(yte,pred).tolist()}
joblib.dump(pipe,OUT/'random_forest_pipeline.joblib'); (OUT/'model_metadata.json').write_text(json.dumps({'features':FEATURES,'metrics':metrics,'dataset':'demo_health_risk.csv','note':'Demo dataset for software validation; replace with an ethically sourced Kaggle dataset before research claims.'},indent=2)); print(json.dumps(metrics,indent=2))
