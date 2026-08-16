GENETIC HEALTH GUARDIAN - UI FIX PACK

Replace your project's frontend/main.tsx with the main.tsx in this pack.

What this fixes/adds:
1. Family history can contain multiple diseases per relative without sending values > 1 to the existing prediction API.
2. Low / Medium / High severity remains visible for the patient's detailed record.
3. Smoking and Alcohol remain Often / Sometimes / No.
4. Removes the old "Why the model scored this way" zero-impact list from the result UI.
5. Personalized lifestyle plan is actionable and uses completion checkboxes.
6. Completion progress is shown as a percentage and produces appreciation popups.
7. Daily Tracking has daily inputs plus a persistent weekly exercise checklist.
8. Smoking reduction suggestions include walking, cooking, workouts, hobbies, calls, trigger tracking and support.
9. Alcohol reduction suggestions include alcohol-free days, non-alcoholic replacements, exercise, cooking, hobbies and trigger planning.
10. Optional medical-history PDF selector remains available. The current trained model does not automatically read PDF contents.

IMPORTANT:
- This pack changes the frontend only.
- The existing model accepts the structured family-history fields as 0/1 values. Detailed disease names and severity are kept in the UI, while prediction receives only whether each relative has recorded history.
- Do not replace your backend/model files with this frontend-only pack.

Run after copying:
1. Stop Vite with Ctrl+C.
2. In frontend: npm run dev
3. Keep backend running on http://127.0.0.1:8000
4. Refresh the browser with Ctrl+F5.
