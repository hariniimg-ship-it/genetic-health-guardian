# API test cases
| Case | Input | Expected |
|---|---|---|
| Register patient | valid email + password + patient role | 200 + JWT |
| Register doctor | valid email + password + licence + specialization | 200 + JWT + pending verification |
| Duplicate email | existing email | 409 |
| Invalid health input | BMI=5 | 422 |
| Missing token | POST /predict | 401/403 |
| Valid prediction | valid health profile | risk probability, label, score, SHAP factors |
| What-if | changed exercise/sleep/stress | current vs simulated results |
