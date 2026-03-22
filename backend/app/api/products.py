import uuid

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.db import get_db_session
from app.models import Product
from app.schemas import ProductCreate, ProductRead, ProductUpdate

router = APIRouter(prefix="/products", tags=["products"])


def to_product_read(product: Product) -> ProductRead:
    return ProductRead(
        id=str(product.id),
        name=product.name,
        slug=product.slug,
        description=product.description,
        targetMarket=product.target_market,
        vision=product.vision,
        lifecyclePhase=product.lifecycle_phase,
        ownerTeam=product.owner_team,
        languages=product.languages,
        metadata=product.metadata_json,
        createdAt=product.created_at,
        updatedAt=product.updated_at,
    )


@router.get("", response_model=list[ProductRead])
async def list_products(session: AsyncSession = Depends(get_db_session)) -> list[ProductRead]:
    result = await session.execute(select(Product).order_by(Product.created_at.desc()))
    return [to_product_read(row) for row in result.scalars().all()]


@router.post("", response_model=ProductRead, status_code=status.HTTP_201_CREATED)
async def create_product(payload: ProductCreate, session: AsyncSession = Depends(get_db_session)) -> ProductRead:
    product = Product(
        name=payload.name,
        slug=payload.slug,
        description=payload.description,
        target_market=payload.targetMarket,
        vision=payload.vision,
        lifecycle_phase=payload.lifecyclePhase,
        owner_team=payload.ownerTeam,
        languages=payload.languages,
        metadata_json=payload.metadata,
    )
    session.add(product)
    await session.commit()
    await session.refresh(product)
    return to_product_read(product)


@router.get("/{product_id}", response_model=ProductRead)
async def read_product(product_id: uuid.UUID, session: AsyncSession = Depends(get_db_session)) -> ProductRead:
    product = await session.get(Product, product_id)
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    return to_product_read(product)


@router.patch("/{product_id}", response_model=ProductRead)
async def update_product(
    product_id: uuid.UUID,
    payload: ProductUpdate,
    session: AsyncSession = Depends(get_db_session),
) -> ProductRead:
    product = await session.get(Product, product_id)
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")

    patch = payload.model_dump(exclude_unset=True)
    if "name" in patch:
        product.name = patch["name"]
    if "slug" in patch:
        product.slug = patch["slug"]
    if "description" in patch:
        product.description = patch["description"]
    if "targetMarket" in patch:
        product.target_market = patch["targetMarket"]
    if "vision" in patch:
        product.vision = patch["vision"]
    if "lifecyclePhase" in patch:
        product.lifecycle_phase = patch["lifecyclePhase"]
    if "ownerTeam" in patch:
        product.owner_team = patch["ownerTeam"]
    if "languages" in patch:
        product.languages = patch["languages"]
    if "metadata" in patch:
        product.metadata_json = patch["metadata"]

    await session.commit()
    await session.refresh(product)
    return to_product_read(product)


@router.delete("/{product_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_product(product_id: uuid.UUID, session: AsyncSession = Depends(get_db_session)) -> None:
    product = await session.get(Product, product_id)
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")

    await session.delete(product)
    await session.commit()
