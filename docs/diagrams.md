# Evaluation diagrams
## Family-history flow
```mermaid
flowchart TD
P[Patient profile] --> FH[Bloodline history: parents, siblings, grandparents]
FH --> FS[Family-history score]
P --> FE[Health/lifestyle features]
FS --> ML[Random Forest]
FE --> ML
ML --> R[Risk probability]
R --> X[SHAP explanation]
R --> W[What-if simulation]
R --> D[Dashboard]
```
## ER diagram
```mermaid
erDiagram
USER ||--o| HEALTH_PROFILE : has
USER ||--o{ PREDICTION : creates
USER ||--o| DOCTOR_PROFILE : has
USER { int id string email string role }
HEALTH_PROFILE { int id int user_id json family_history }
PREDICTION { int id int user_id float risk_probability float health_score }
DOCTOR_PROFILE { int id int user_id string license_number string verification_status }
```
