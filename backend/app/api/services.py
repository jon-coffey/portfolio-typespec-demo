import uuid

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.db import get_db_session
from app.models import Product, Service
from app.schemas import ServiceCreate, ServiceRead, ServiceUpdate

router = APIRouter(prefix="/services", tags=["services"])


async def validate_product_ids(product_ids: list[str], session: AsyncSession) -> None:
    seen: set[str] = set()
    for product_id in product_ids:
        if product_id in seen:
            raise HTTPException(status_code=400, detail="Produktreferenzen dürfen nicht doppelt sein")
        seen.add(product_id)
        product = await session.get(Product, uuid.UUID(product_id))
        if not product:
            raise HTTPException(status_code=400, detail="Referenziertes Produkt wurde nicht gefunden")


def to_service_read(service: Service) -> ServiceRead:
    return ServiceRead(
        id=str(service.id),
        name=service.name,
        slug=service.slug,
        description=service.description,
        serviceType=service.service_type,
        providedProductIds=service.provided_product_ids,
        contributingProductIds=service.contributing_product_ids,
        createdAt=service.created_at,
        updatedAt=service.updated_at,
    )


@router.get("", response_model=list[ServiceRead])
async def list_services(session: AsyncSession = Depends(get_db_session)) -> list[ServiceRead]:
    result = await session.execute(select(Service).order_by(Service.created_at.desc()))
    return [to_service_read(row) for row in result.scalars().all()]


@router.post("", response_model=ServiceRead, status_code=status.HTTP_201_CREATED)
async def create_service(payload: ServiceCreate, session: AsyncSession = Depends(get_db_session)) -> ServiceRead:
    await validate_product_ids(payload.providedProductIds, session)
    await validate_product_ids(payload.contributingProductIds, session)

    service = Service(
        name=payload.name,
        slug=payload.slug,
        description=payload.description,
        service_type=payload.serviceType,
        provided_product_ids=payload.providedProductIds,
        contributing_product_ids=payload.contributingProductIds,
    )
    session.add(service)
    await session.commit()
    await session.refresh(service)
    return to_service_read(service)


@router.patch("/{service_id}", response_model=ServiceRead)
async def update_service(
    service_id: uuid.UUID,
    payload: ServiceUpdate,
    session: AsyncSession = Depends(get_db_session),
) -> ServiceRead:
    service = await session.get(Service, service_id)
    if not service:
        raise HTTPException(status_code=404, detail="Service not found")

    patch = payload.model_dump(exclude_unset=True)
    if "providedProductIds" in patch:
        await validate_product_ids(patch["providedProductIds"], session)
        service.provided_product_ids = patch["providedProductIds"]
    if "contributingProductIds" in patch:
        await validate_product_ids(patch["contributingProductIds"], session)
        service.contributing_product_ids = patch["contributingProductIds"]
    if "name" in patch:
        service.name = patch["name"]
    if "slug" in patch:
        service.slug = patch["slug"]
    if "description" in patch:
        service.description = patch["description"]
    if "serviceType" in patch:
        service.service_type = patch["serviceType"]

    await session.commit()
    await session.refresh(service)
    return to_service_read(service)
