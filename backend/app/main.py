from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.integrations import router as integrations_router
from app.api.people import router as people_router
from app.api.products import router as products_router
from app.api.services import router as services_router
from app.api.technologies import router as technologies_router
from app.config import settings
from app.graphql import graphql_router

app = FastAPI(title=settings.app_name)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[origin.strip() for origin in settings.cors_origins.split(",") if origin.strip()],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(products_router, prefix=settings.api_prefix)
app.include_router(services_router, prefix=settings.api_prefix)
app.include_router(people_router, prefix=settings.api_prefix)
app.include_router(technologies_router, prefix=settings.api_prefix)
app.include_router(integrations_router, prefix=settings.api_prefix)
app.include_router(graphql_router, prefix="/graphql", tags=["graphql"])


@app.get("/healthz")
async def healthz() -> dict[str, str]:
    return {"status": "ok"}
