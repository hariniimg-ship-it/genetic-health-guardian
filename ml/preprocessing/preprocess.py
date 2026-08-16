import pandas as pd
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2]
def load_and_clean(path):
 df=pd.read_csv(path).drop_duplicates(); df=df.replace([float('inf'),float('-inf')],pd.NA); return df.dropna()
if __name__=='__main__': print(load_and_clean(ROOT/'ml/dataset/demo_health_risk.csv').describe())
