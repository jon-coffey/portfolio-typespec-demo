import uuid
from typing import Any

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.db import get_db_session
from app.models import Person, Product, Service
from app.schemas import PersonCreate, PersonRead, PersonUpdate

router = APIRouter(prefix="/people", tags=["people"])


def normalize_assignments(raw: list[Any]) -> list[dict[str, Any]]:
    assignments: list[dict[str, Any]] = []
    for entry in raw:
        if isinstance(entry, str):
            assignments.append({"targetType": "product", "targetId": entry, "allocationPercent": 100})
            continue
        if isinstance(entry, dict):
            target_type = entry.get("targetType")
            target_id = entry.get("targetId")
            allocation_percent = entry.get("allocationPercent")
            if isinstance(target_type, str) and isinstance(target_id, str) and isinstance(allocation_percent, int):
                assignments.append(
                    {"targetType": target_type, "targetId": target_id, "allocationPercent": allocation_percent}
                )
                continue

            product_id = entry.get("productId")
            if isinstance(product_id, str) and isinstance(allocation_percent, int):
                assignments.append(
                    {"targetType": "product", "targetId": product_id, "allocationPercent": allocation_percent}
                )
    return assignments


async def validate_assignments(assignments: list[dict[str, Any]], session: AsyncSession) -> None:
    if not assignments:
        raise HTTPException(status_code=400, detail="Jede Person braucht mindestens eine Zuordnung zu Produkt oder Service")

    total = 0
    targets: set[tuple[str, str]] = set()
    for assignment in assignments:
        target_type = assignment["targetType"]
        target_id = assignment["targetId"]
        allocation = assignment["allocationPercent"]

        if target_type not in {"product", "service"}:
            raise HTTPException(status_code=400, detail="Zuordnungen müssen auf Produkt oder Service zeigen")

        key = (target_type, target_id)
        if key in targets:
            raise HTTPException(status_code=400, detail="Zuordnung darf pro Person nur einmal vorkommen")
        targets.add(key)

        if allocation < 1 or allocation > 100:
            raise HTTPException(status_code=400, detail="Allocation muss zwischen 1 und 100 liegen")

        if target_type == "product":
            target_exists = await session.get(Product, uuid.UUID(target_id))
        else:
            target_exists = await session.get(Service, uuid.UUID(target_id))
        if not target_exists:
            raise HTTPException(status_code=400, detail="Zuordnungsziel wurde nicht gefunden")

        total += allocation

    if total > 100:
        raise HTTPException(status_code=400, detail="Gesamtauslastung einer Person darf 100% nicht überschreiten")


def to_person_read(person: Person) -> PersonRead:
    assignments = normalize_assignments(person.work_assignments)
    return PersonRead(
        id=str(person.id),
        fullName=person.full_name,
        email=person.email,
        role=person.role,
        workAssignments=assignments,
        createdAt=person.created_at,
    )


@router.get("", response_model=list[PersonRead])
async def list_people(session: AsyncSession = Depends(get_db_session)) -> list[PersonRead]:
    result = await session.execute(select(Person).order_by(Person.created_at.desc()))
    return [to_person_read(row) for row in result.scalars().all()]


@router.post("", response_model=PersonRead, status_code=status.HTTP_201_CREATED)
async def create_person(payload: PersonCreate, session: AsyncSession = Depends(get_db_session)) -> PersonRead:
    assignments = [assignment.model_dump() for assignment in payload.workAssignments]
    await validate_assignments(assignments, session)

    person = Person(
        full_name=payload.fullName,
        email=payload.email,
        role=payload.role,
        work_assignments=assignments,
    )
    session.add(person)
    await session.commit()
    await session.refresh(person)
    return to_person_read(person)


@router.patch("/{person_id}", response_model=PersonRead)
async def update_person(
    person_id: uuid.UUID,
    payload: PersonUpdate,
    session: AsyncSession = Depends(get_db_session),
) -> PersonRead:
    person = await session.get(Person, person_id)
    if not person:
        raise HTTPException(status_code=404, detail="Person not found")

    patch = payload.model_dump(exclude_unset=True)
    if "fullName" in patch:
        person.full_name = patch["fullName"]
    if "email" in patch:
        person.email = patch["email"]
    if "role" in patch:
        person.role = patch["role"]
    if "workAssignments" in patch:
        await validate_assignments(patch["workAssignments"], session)
        person.work_assignments = patch["workAssignments"]

    await session.commit()
    await session.refresh(person)
    return to_person_read(person)
