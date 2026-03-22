from datetime import datetime
from typing import Any

from pydantic import BaseModel, ConfigDict, Field


class ProductBase(BaseModel):
    name: str
    slug: str
    description: str | None = None
    targetMarket: str
    vision: str | None = None
    lifecyclePhase: str
    ownerTeam: str | None = None
    languages: list[str] = Field(default_factory=list)
    metadata: dict[str, Any] = Field(default_factory=dict)


class ProductCreate(ProductBase):
    pass


class ProductUpdate(BaseModel):
    name: str | None = None
    slug: str | None = None
    description: str | None = None
    targetMarket: str | None = None
    vision: str | None = None
    lifecyclePhase: str | None = None
    ownerTeam: str | None = None
    languages: list[str] | None = None
    metadata: dict[str, Any] | None = None


class ProductRead(ProductBase):
    model_config = ConfigDict(from_attributes=True)

    id: str
    createdAt: datetime
    updatedAt: datetime


class ServiceBase(BaseModel):
    name: str
    slug: str
    description: str | None = None
    serviceType: str
    providedProductIds: list[str] = Field(default_factory=list)
    contributingProductIds: list[str] = Field(default_factory=list)


class ServiceCreate(ServiceBase):
    pass


class ServiceUpdate(BaseModel):
    name: str | None = None
    slug: str | None = None
    description: str | None = None
    serviceType: str | None = None
    providedProductIds: list[str] | None = None
    contributingProductIds: list[str] | None = None


class ServiceRead(ServiceBase):
    model_config = ConfigDict(from_attributes=True)

    id: str
    createdAt: datetime
    updatedAt: datetime


class WorkAssignment(BaseModel):
    targetType: str
    targetId: str
    allocationPercent: int = Field(ge=1, le=100)


class PersonBase(BaseModel):
    fullName: str
    email: str
    role: str
    workAssignments: list[WorkAssignment] = Field(default_factory=list)


class PersonCreate(PersonBase):
    pass


class PersonUpdate(BaseModel):
    fullName: str | None = None
    email: str | None = None
    role: str | None = None
    workAssignments: list[WorkAssignment] | None = None


class PersonRead(PersonBase):
    model_config = ConfigDict(from_attributes=True)

    id: str
    createdAt: datetime


class TechnologyBase(BaseModel):
    name: str
    category: str
    maturity: str
    productIds: list[str] = Field(default_factory=list)


class TechnologyCreate(TechnologyBase):
    pass


class TechnologyUpdate(BaseModel):
    name: str | None = None
    category: str | None = None
    maturity: str | None = None
    productIds: list[str] | None = None


class TechnologyRead(TechnologyBase):
    model_config = ConfigDict(from_attributes=True)

    id: str


class IntegrationBase(BaseModel):
    sourceProductId: str
    targetProductId: str
    integrationType: str
    protocol: str
    notes: str | None = None


class IntegrationCreate(IntegrationBase):
    pass


class IntegrationUpdate(BaseModel):
    sourceProductId: str | None = None
    targetProductId: str | None = None
    integrationType: str | None = None
    protocol: str | None = None
    notes: str | None = None


class IntegrationRead(IntegrationBase):
    model_config = ConfigDict(from_attributes=True)

    id: str
