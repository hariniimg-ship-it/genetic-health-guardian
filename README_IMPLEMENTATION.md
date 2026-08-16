# Genetic Health Guardian – Real-life preventive workflow upgrade

This pack keeps the existing trained Random Forest + KNN models and upgrades the application around them.

## What changed

- Risk Assessment no longer shows the old side popup.
- Removed the old zero-valued “Why the model scored this way” explanation from the UI.
- Family history supports multiple diseases per father/mother/siblings/grandparents with Low/Medium/High relevance and an Other text field.
- Smoking and alcohol are Often / Sometimes / No.
- Optional medical-history PDF upload now reaches the backend, is stored in the patient workspace, and is parsed for readable measurements/lifestyle/family-history clues.
- Extracted PDF values are shown as **suggested assessment updates**; the patient reviews them and applies them before running the model.
- Record-aware recommendations appear after upload when the sample contains relevant findings (for example vitamin D, glucose/HbA1c, or LDL flags).
- Daily Tracking has automatic current date, saved daily records, and weekly exercise completion.
- Lifestyle plan is an actionable checklist with completion percentage and appreciation messages.
- Smoking/alcohol plans focus on replacement activities such as walking, cooking, workouts, hobbies and trigger planning; professional support is an escalation, not a daily requirement.
- What-if simulation explains “percentage points” clearly and explicitly says it is a model simulation, not a guaranteed health outcome.
- Find Care searches nearby healthcare locations using OpenStreetMap and includes a production note that clinician credentials must be verified through an authorized registry.
- The doctor portal is reframed as a consent-first professional workspace instead of inventing verified doctors.

## Files changed

### Frontend
- `frontend/src/main.tsx`
- `frontend/src/services/api.ts`
- `frontend/src/index.css`

### Backend
- `backend/app/main.py`
- `backend/app/models/__init__.py`
- `backend/app/models/health_extra.py` **new**
- `backend/app/routes/medical_records.py` **new**
- `backend/app/routes/tracking.py` **new**
- `backend/app/routes/care.py` **new**
- `backend/app/services/medical_records.py` **new**
- `backend/requirements.txt`

The existing model files are intentionally preserved.

## Beginner run steps

### 1. Backend

Open PowerShell:

```powershell
cd C:\Users\mghar\OneDrive\Desktop\genetic_health_guardian_final_year_project\genetic_health_project\backend
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
python -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```

Keep this terminal open.

### 2. Frontend

Open a second PowerShell:

```powershell
cd C:\Users\mghar\OneDrive\Desktop\genetic_health_guardian_final_year_project\genetic_health_project\frontend
npm install
npm run dev
```

Open the Vite URL, normally `http://localhost:5173`.

### 3. Demo PDF

`docs/Genetic_Health_Guardian_Demo_Medical_Record.pdf` is a **fictional demo record**, not a real patient record. It contains demo values including BMI, blood pressure, glucose, HbA1c, LDL, vitamin D and family-history examples so the PDF workflow has visible findings.

### 4. Important demo flow

1. Login as patient.
2. Enter normal structured health data and run assessment.
3. Note the risk result.
4. Upload the demo PDF under **Medical Records**.
5. Click **Apply to assessment**.
6. Review the suggested values.
7. Run **Risk Assessment** again.
8. Show the record-aware findings and recommendations.
9. Open **Daily Tracking** and save today’s record.
10. Open **Find Care** only when professional review is appropriate or desired.

## Safety / production note

This is a final-year-project preventive risk-awareness application. It must not be presented as a diagnostic device. PDF extraction is intentionally conservative and asks the user to review/apply suggestions. Real clinical deployment requires validation, privacy/security controls, consent, audit logging, OCR for scanned documents, and authorized clinician/registry integrations.
