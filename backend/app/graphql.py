from datetime import datetime

import strawberry
from fastapi import Depends
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from strawberry.fastapi import GraphQLRouter
from strawberry.scalars import JSON

from app.db import get_db_session
from app.models import Integration, Person, Product, Service, Technology


@strawberry.type
class WorkAssignmentNode:
    target_type: str
    target_id: str
    allocation_percent: int


@strawberry.type
class ProductNode:
    id: str
    name: str
    slug: str
    description: str | None
    target_market: str
    vision: str | None
    lifecycle_phase: str
    owner_team: str | None
    languages: list[str]
    metadata: JSON
    created_at: datetime
    updated_at: datetime


@strawberry.type
class ServiceNode:
    id: str
    name: str
    slug: str
    description: str | None
    service_type: str
    provided_product_ids: list[str]
    contributing_product_ids: list[str]
    created_at: datetime
    updated_at: datetime


@strawberry.type
class PersonNode:
    id: str
    full_name: str
    email: str
    role: str
    work_assignments: list[WorkAssignmentNode]
    created_at: datetime


@strawberry.type
class TechnologyNode:
    id: str
    name: str
    category: str
    maturity: str
    product_ids: list[str]


@strawberry.type
class IntegrationNode:
    id: str
    source_product_id: str
    target_product_id: str
    integration_type: str
    protocol: str
    notes: str | None


def to_product_node(row: Product) -> ProductNode:
    return ProductNode(
        id=str(row.id),
        name=row.name,
        slug=row.slug,
        description=row.description,
        target_market=row.target_market,
        vision=row.vision,
        lifecycle_phase=row.lifecycle_phase,
        owner_team=row.owner_team,
        languages=row.languages,
        metadata=row.metadata_json,
        created_at=row.created_at,
        updated_at=row.updated_at,
    )


def to_service_node(row: Service) -> ServiceNode:
    return ServiceNode(
        id=str(row.id),
        name=row.name,
        slug=row.slug,
        description=row.description,
        service_type=row.service_type,
        provided_product_ids=row.provided_product_ids,
        contributing_product_ids=row.contributing_product_ids,
        created_at=row.created_at,
        updated_at=row.updated_at,
    )


def to_person_node(row: Person) -> PersonNode:
    assignments: list[WorkAssignmentNode] = []
    for entry in row.work_assignments:
        if isinstance(entry, str):
            assignments.append(WorkAssignmentNode(target_type="product", target_id=entry, allocation_percent=100))
            continue
        if isinstance(entry, dict):
            target_type = entry.get("targetType")
            target_id = entry.get("targetId")
            allocation_percent = entry.get("allocationPercent")
            if isinstance(target_type, str) and isinstance(target_id, str) and isinstance(allocation_percent, int):
                assignments.append(
                    WorkAssignmentNode(
                        target_type=target_type,
                        target_id=target_id,
                        allocation_percent=allocation_percent,
                    )
                )
                continue

            product_id = entry.get("productId")
            if isinstance(product_id, str) and isinstance(allocation_percent, int):
                assignments.append(
                    WorkAssignmentNode(target_type="product", target_id=product_id, allocation_percent=allocation_percent)
                )

    return PersonNode(
        id=str(row.id),
        full_name=row.full_name,
        email=row.email,
        role=row.role,
        work_assignments=assignments,
        created_at=row.created_at,
    )


def to_technology_node(row: Technology) -> TechnologyNode:
    return TechnologyNode(
        id=str(row.id),
        name=row.name,
        category=row.category,
        maturity=row.maturity,
        product_ids=row.product_ids,
    )


def to_integration_node(row: Integration) -> IntegrationNode:
    return IntegrationNode(
        id=str(row.id),
        source_product_id=str(row.source_product_id),
        target_product_id=str(row.target_product_id),
        integration_type=row.integration_type,
        protocol=row.protocol,
        notes=row.notes,
    )


@strawberry.type
class Query:
    @strawberry.field
    async def products(self, info: strawberry.Info) -> list[ProductNode]:
        session: AsyncSession = info.context["session"]
        result = await session.execute(select(Product).order_by(Product.created_at.desc()))
        return [to_product_node(row) for row in result.scalars().all()]

    @strawberry.field
    async def services(self, info: strawberry.Info) -> list[ServiceNode]:
        session: AsyncSession = info.context["session"]
        result = await session.execute(select(Service).order_by(Service.created_at.desc()))
        return [to_service_node(row) for row in result.scalars().all()]

    @strawberry.field
    async def people(self, info: strawberry.Info) -> list[PersonNode]:
        session: AsyncSession = info.context["session"]
        result = await session.execute(select(Person).order_by(Person.created_at.desc()))
        return [to_person_node(row) for row in result.scalars().all()]

    @strawberry.field
    async def technologies(self, info: strawberry.Info) -> list[TechnologyNode]:
        session: AsyncSession = info.context["session"]
        result = await session.execute(select(Technology).order_by(Technology.name.asc()))
        return [to_technology_node(row) for row in result.scalars().all()]

    @strawberry.field
    async def integrations(self, info: strawberry.Info) -> list[IntegrationNode]:
        session: AsyncSession = info.context["session"]
        result = await session.execute(select(Integration))
        return [to_integration_node(row) for row in result.scalars().all()]


async def get_graphql_context(session: AsyncSession = Depends(get_db_session)) -> dict[str, AsyncSession]:
    return {"session": session}


schema = strawberry.Schema(query=Query)
graphql_router = GraphQLRouter(schema, graphql_ide="graphiql", context_getter=get_graphql_context)
