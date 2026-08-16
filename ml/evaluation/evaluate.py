import json
from pathlib import Path
p=Path(__file__).resolve().parents[2]/'ml/models/model_metadata.json'
print(json.dumps(json.loads(p.read_text()),indent=2) if p.exists() else 'Train model first.')
