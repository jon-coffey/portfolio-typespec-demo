import uuid

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.db import get_db_session
from app.models import Integration
from app.schemas import IntegrationCreate, IntegrationRead, IntegrationUpdate

router = APIRouter(prefix="/integrations", tags=["integrations"])


def to_integration_read(integration: Integration) -> IntegrationRead:
    return IntegrationRead(
        id=str(integration.id),
        sourceProductId=str(integration.source_product_id),
        targetProductId=str(integration.target_product_id),
        integrationType=integration.integration_type,
        protocol=integration.protocol,
        notes=integration.notes,
    )


@router.get("", response_model=list[IntegrationRead])
async def list_integrations(session: AsyncSession = Depends(get_db_session)) -> list[IntegrationRead]:
    result = await session.execute(select(Integration))
    return [to_integration_read(row) for row in result.scalars().all()]


@router.post("", response_model=IntegrationRead, status_code=status.HTTP_201_CREATED)
async def create_integration(payload: IntegrationCreate, session: AsyncSession = Depends(get_db_session)) -> IntegrationRead:
    integration = Integration(
        source_product_id=uuid.UUID(payload.sourceProductId),
        target_product_id=uuid.UUID(payload.targetProductId),
        integration_type=payload.integrationType,
        protocol=payload.protocol,
        notes=payload.notes,
    )
    session.add(integration)
    await session.commit()
    await session.refresh(integration)
    return to_integration_read(integration)


@router.patch("/{integration_id}", response_model=IntegrationRead)
async def update_integration(
    integration_id: uuid.UUID,
    payload: IntegrationUpdate,
    session: AsyncSession = Depends(get_db_session),
) -> IntegrationRead:
    integration = await session.get(Integration, integration_id)
    if not integration:
        raise HTTPException(status_code=404, detail="Integration not found")

    patch = payload.model_dump(exclude_unset=True)
    if "sourceProductId" in patch:
        integration.source_product_id = uuid.UUID(patch["sourceProductId"])
    if "targetProductId" in patch:
        integration.target_product_id = uuid.UUID(patch["targetProductId"])
    if "integrationType" in patch:
        integration.integration_type = patch["integrationType"]
    if "protocol" in patch:
        integration.protocol = patch["protocol"]
    if "notes" in patch:
        integration.notes = patch["notes"]

    await session.commit()
    await session.refresh(integration)
    return to_integration_read(integration)
