# Genetic Health Guardian
## Prediction of Genetic Disease and Personalized Lifestyle Recommendation System

A full-stack final-year CSE/AIML project for **preventive hereditary-risk awareness**. It combines a React interface, FastAPI backend, PostgreSQL, Random Forest, SHAP explanations, personalized recommendations, a family-history module, a What-If simulator and separate patient/doctor accounts.

> **Important:** This project is an educational risk-awareness prototype. A model trained on non-clinical or Kaggle data must not be presented as a medical diagnosis or as a validated clinical tool.

## Features
- Patient and doctor authentication with JWT and Argon2 password hashing.
- Health profile: age, BMI, activity, sleep, stress, smoking, alcohol and diet.
- Connected bloodline family-history inputs for parents, siblings and grandparents.
- Random Forest hereditary-risk model.
- SHAP-based feature explanation.
- Personalized lifestyle recommendations.
- What-If simulator comparing current vs changed lifestyle inputs.
- Overall health score and assessment history.
- Doctor registration with licence number and specialization.
- Verification status field with a safe integration boundary for an authorized registry.
- PostgreSQL persistence and FastAPI Swagger documentation.
- Responsive dark dashboard.

## Architecture
React → FastAPI → ML service + PostgreSQL. See `docs/architecture.md` and `docs/diagrams.md`.

## Project structure
```text
frontend/              React + TypeScript UI
backend/               FastAPI API, auth, DB models, services
ml/                    dataset, preprocessing, training, evaluation, inference
ml/models/              trained model + metadata
database/              database notes/scripts
docs/                   architecture + diagrams
tests/                  ML tests
Dockerfile*             not required; PostgreSQL is containerized by compose
docker-compose.yml      PostgreSQL
README.md
```

## Windows setup
### 1. Prerequisites
Install Python 3.11+, Node.js 20+, Git and Docker Desktop.

### 2. Start PostgreSQL
```powershell
docker compose up -d postgres
```

### 3. Backend
```powershell
cd backend
py -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env
cd ..
python ml\training\train.py
uvicorn backend.app.main:app --reload --port 8000
```
If PowerShell blocks activation, use `Set-ExecutionPolicy -Scope Process Bypass` for the current terminal.

### 4. Frontend
Open a second terminal:
```powershell
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173`.

## ML training
The included `ml/dataset/demo_health_risk.csv` is synthetic and exists only to make the software runnable immediately. For the final academic experiment, place your approved Kaggle dataset in `ml/dataset/`, map its columns to the nine features used by `train.py`, and document the dataset license, provenance, preprocessing and limitations.

Run:
```powershell
python ml\preprocessing\preprocess.py
python ml\training\train.py
python ml\evaluation\evaluate.py
```
The trained pipeline is saved to `ml/models/random_forest_pipeline.joblib` and metadata/metrics to `ml/models/model_metadata.json`.

### Why Random Forest?
It handles nonlinear feature interactions, mixed health/lifestyle variables, is relatively interpretable through feature importance/SHAP, and performs well as a strong tabular baseline. For a thesis, compare it against Logistic Regression and optionally XGBoost, then report the same validation protocol.

## API
- `POST /auth/register`
- `POST /auth/login`
- `GET /health`
- `GET /profile`
- `PUT /profile`
- `POST /predict`
- `POST /recommendations`
- `POST /explain`
- `POST /what-if`
- `GET /history`
- `GET /doctors`
- `GET /doctors/me`
- `GET /docs` Swagger UI

## Security
- JWT access tokens
- Argon2 password hashing
- Role checks for doctor-only endpoints
- Pydantic input validation
- CORS allowlist from environment
- No secrets in source code
- PostgreSQL parameterized ORM queries

HTTPS should be terminated by a reverse proxy in deployment. OAuth 2.0/OIDC can be added when integrating with a real identity provider; the current implementation uses FastAPI's OAuth2 bearer-token flow with JWT access tokens.

## Testing
```powershell
pytest -q
```
Important test cases:
1. Valid model input → probability between 0 and 1 and a risk label.
2. Invalid age/BMI → Pydantic validation error.
3. Wrong password → HTTP 401.
4. Missing JWT → HTTP 401.
5. Patient calling doctor-only route → HTTP 403.
6. What-if input → current and simulated risk plus score change.

## Limitations
- No clinical validation.
- Demo data is synthetic; Kaggle data must be reviewed before use.
- Family history is represented as structured binary indicators rather than a full pedigree graph.
- Doctor licence verification is not claimed to be official; it needs an authorized registry integration/admin workflow.
- Recommendations are general wellness guidance and should be reviewed by qualified professionals.

## Future scope
- Consent-based patient-to-doctor record sharing.
- Pedigree graph visualization and inheritance-aware models.
- Authorized medical-registry verification.
- Federated/privacy-preserving training.
- Model calibration and external validation.
- Audit logs and clinician review workflows.
- OIDC/OAuth2 identity provider integration.

## Viva-ready explanation
**Problem:** hereditary risks can remain unnoticed until symptoms appear.
**Solution:** combine family history and lifestyle signals into an ML-based awareness score, explain the important factors, and let users explore lifestyle changes.
**Innovation:** connected bloodline history + explainability + What-If simulation + patient/doctor workflow.
**ML:** Random Forest for tabular nonlinear risk classification; SHAP for explanations.
**Backend:** FastAPI exposes secure REST endpoints and stores profiles/predictions in PostgreSQL.
**Safety:** the application communicates risk awareness, not diagnosis; clinical deployment requires validated datasets, regulatory review, consent and clinician oversight.
