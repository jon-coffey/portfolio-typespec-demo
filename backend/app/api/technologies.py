import uuid

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.db import get_db_session
from app.models import Technology
from app.schemas import TechnologyCreate, TechnologyRead, TechnologyUpdate

router = APIRouter(prefix="/technologies", tags=["technologies"])


def to_technology_read(technology: Technology) -> TechnologyRead:
    return TechnologyRead(
        id=str(technology.id),
        name=technology.name,
        category=technology.category,
        maturity=technology.maturity,
        productIds=technology.product_ids,
    )


@router.get("", response_model=list[TechnologyRead])
async def list_technologies(session: AsyncSession = Depends(get_db_session)) -> list[TechnologyRead]:
    result = await session.execute(select(Technology).order_by(Technology.name.asc()))
    return [to_technology_read(row) for row in result.scalars().all()]


@router.post("", response_model=TechnologyRead, status_code=status.HTTP_201_CREATED)
async def create_technology(payload: TechnologyCreate, session: AsyncSession = Depends(get_db_session)) -> TechnologyRead:
    technology = Technology(
        name=payload.name,
        category=payload.category,
        maturity=payload.maturity,
        product_ids=payload.productIds,
    )
    session.add(technology)
    await session.commit()
    await session.refresh(technology)
    return to_technology_read(technology)


@router.patch("/{technology_id}", response_model=TechnologyRead)
async def update_technology(
    technology_id: uuid.UUID,
    payload: TechnologyUpdate,
    session: AsyncSession = Depends(get_db_session),
) -> TechnologyRead:
    technology = await session.get(Technology, technology_id)
    if not technology:
        raise HTTPException(status_code=404, detail="Technology not found")

    patch = payload.model_dump(exclude_unset=True)
    if "name" in patch:
        technology.name = patch["name"]
    if "category" in patch:
        technology.category = patch["category"]
    if "maturity" in patch:
        technology.maturity = patch["maturity"]
    if "productIds" in patch:
        technology.product_ids = patch["productIds"]

    await session.commit()
    await session.refresh(technology)
    return to_technology_read(technology)
