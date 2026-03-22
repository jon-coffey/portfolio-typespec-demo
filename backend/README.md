# Backend (FastAPI + SQLAlchemy async)

## Start lokal

```bash
uv sync
uv run alembic upgrade head
uv run uvicorn app.main:app --reload
```

## Wichtige Endpunkte

- `GET /healthz`
- `GET/POST /api/v1/products`
- `GET/PATCH/DELETE /api/v1/products/{product_id}`
- `GET/POST /api/v1/people`
- `GET/POST /api/v1/technologies`
- `GET/POST /api/v1/integrations`
- `GET/POST /graphql` (read-only Query API + GraphiQL UI)
