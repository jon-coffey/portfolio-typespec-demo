"""add services and migrate people assignments

Revision ID: 202603220740
Revises: 202603211900
Create Date: 2026-03-22 07:40:00
"""

from collections.abc import Sequence
from typing import Any, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

revision: str = "202603220740"
down_revision: Union[str, None] = "202603211900"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


people_table = sa.table(
    "people",
    sa.column("id", postgresql.UUID(as_uuid=True)),
    sa.column("product_ids", postgresql.JSONB(astext_type=sa.Text())),
)


def normalize_assignments(raw: Any) -> list[dict[str, Any]]:
    if not isinstance(raw, list):
        return []

    normalized: list[dict[str, Any]] = []
    for entry in raw:
        if isinstance(entry, str):
            normalized.append({"targetType": "product", "targetId": entry, "allocationPercent": 100})
            continue
        if isinstance(entry, dict):
            target_type = entry.get("targetType")
            target_id = entry.get("targetId")
            allocation_percent = entry.get("allocationPercent")
            if isinstance(target_type, str) and isinstance(target_id, str) and isinstance(allocation_percent, int):
                normalized.append(
                    {"targetType": target_type, "targetId": target_id, "allocationPercent": allocation_percent}
                )
                continue

            product_id = entry.get("productId")
            if isinstance(product_id, str):
                normalized.append(
                    {
                        "targetType": "product",
                        "targetId": product_id,
                        "allocationPercent": allocation_percent if isinstance(allocation_percent, int) else 100,
                    }
                )
    return normalized


def downgrade_assignments(raw: Any) -> list[str]:
    if not isinstance(raw, list):
        return []

    downgraded: list[str] = []
    for entry in raw:
        if isinstance(entry, str):
            downgraded.append(entry)
            continue
        if isinstance(entry, dict):
            target_type = entry.get("targetType")
            target_id = entry.get("targetId")
            if target_type == "product" and isinstance(target_id, str):
                downgraded.append(target_id)
                continue
            product_id = entry.get("productId")
            if isinstance(product_id, str):
                downgraded.append(product_id)
    return downgraded


def upgrade() -> None:
    op.create_table(
        "services",
        sa.Column("id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("name", sa.String(length=200), nullable=False),
        sa.Column("slug", sa.String(length=200), nullable=False),
        sa.Column("description", sa.Text(), nullable=True),
        sa.Column("service_type", sa.String(length=40), nullable=False),
        sa.Column("provided_product_ids", postgresql.JSONB(astext_type=sa.Text()), nullable=False),
        sa.Column("contributing_product_ids", postgresql.JSONB(astext_type=sa.Text()), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(op.f("ix_services_slug"), "services", ["slug"], unique=True)

    connection = op.get_bind()
    rows = connection.execute(sa.select(people_table.c.id, people_table.c.product_ids)).all()
    for row in rows:
        connection.execute(
            people_table.update().where(people_table.c.id == row.id).values(product_ids=normalize_assignments(row.product_ids))
        )


def downgrade() -> None:
    connection = op.get_bind()
    rows = connection.execute(sa.select(people_table.c.id, people_table.c.product_ids)).all()
    for row in rows:
        connection.execute(
            people_table.update().where(people_table.c.id == row.id).values(product_ids=downgrade_assignments(row.product_ids))
        )

    op.drop_index(op.f("ix_services_slug"), table_name="services")
    op.drop_table("services")
