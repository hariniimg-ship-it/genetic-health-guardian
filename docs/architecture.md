# Architecture
```mermaid
flowchart LR
A[React + TypeScript] --> B[FastAPI REST API]
B --> C[JWT/Auth]
B --> D[PostgreSQL]
B --> E[ML Service]
E --> F[Random Forest Pipeline]
E --> G[SHAP]
B --> H[Recommendations + What-If]
```

## Key design decision
The request names both Node/Express and FastAPI. Because the requested API contract explicitly says Frontend → FastAPI → ML → Database, this implementation uses FastAPI as the backend and does not add a redundant Express server.
