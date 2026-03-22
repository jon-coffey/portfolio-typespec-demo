import "@typespec/http";
import "@typespec/rest";
import "@typespec/openapi3";

using TypeSpec.Http;
using TypeSpec.Rest;

@service(#{ title: "Portfolio Management API" })
@server("http://localhost:8000", "Local development")
@route("/api/v1")
namespace Portfolio;

model ProductWritable {
  name: string;
  slug: string;
  description?: string;
  targetMarket: string;
  vision?: string;
  lifecyclePhase: "idea" | "mvp" | "growth" | "mature";
  ownerTeam?: string;
  languages: string[];
  metadata?: Record<unknown>;
}

model Product is ProductWritable {
  id: string;
  createdAt: utcDateTime;
  updatedAt: utcDateTime;
}

model ProductCreate is ProductWritable {}

model ProductUpdate {
  name?: string;
  slug?: string;
  description?: string;
  targetMarket?: string;
  vision?: string;
  lifecyclePhase?: "idea" | "mvp" | "growth" | "mature";
  ownerTeam?: string;
  languages?: string[];
  metadata?: Record<unknown>;
}

model ServiceWritable {
  name: string;
  slug: string;
  description?: string;
  serviceType: "shared" | "administrative" | "enablement";
  providedProductIds: string[];
  contributingProductIds: string[];
}

model Service is ServiceWritable {
  id: string;
  createdAt: utcDateTime;
  updatedAt: utcDateTime;
}

model ServiceCreate is ServiceWritable {}

model ServiceUpdate {
  name?: string;
  slug?: string;
  description?: string;
  serviceType?: "shared" | "administrative" | "enablement";
  providedProductIds?: string[];
  contributingProductIds?: string[];
}

model WorkAssignment {
  targetType: "product" | "service";
  targetId: string;
  allocationPercent: int32;
}

model Person {
  id: string;
  fullName: string;
  email: string;
  role: string;
  workAssignments: WorkAssignment[];
  createdAt: utcDateTime;
}

model PersonCreate {
  fullName: string;
  email: string;
  role: string;
  workAssignments: WorkAssignment[];
}

model PersonUpdate {
  fullName?: string;
  email?: string;
  role?: string;
  workAssignments?: WorkAssignment[];
}

model Technology {
  id: string;
  name: string;
  category: string;
  maturity: "adopt" | "trial" | "assess" | "hold";
  productIds: string[];
}

model TechnologyCreate {
  name: string;
  category: string;
  maturity: "adopt" | "trial" | "assess" | "hold";
  productIds: string[];
}

model TechnologyUpdate {
  name?: string;
  category?: string;
  maturity?: "adopt" | "trial" | "assess" | "hold";
  productIds?: string[];
}

model Integration {
  id: string;
  sourceProductId: string;
  targetProductId: string;
  integrationType: "api" | "event" | "batch";
  protocol: string;
  notes?: string;
}

model IntegrationCreate {
  sourceProductId: string;
  targetProductId: string;
  integrationType: "api" | "event" | "batch";
  protocol: string;
  notes?: string;
}

model IntegrationUpdate {
  sourceProductId?: string;
  targetProductId?: string;
  integrationType?: "api" | "event" | "batch";
  protocol?: string;
  notes?: string;
}

@route("/products")
interface ProductsApi {
  @get list(): Product[];
  @post create(@body body: ProductCreate): Product;
  @route("/{id}")
  @get read(@path id: string): Product;
  @route("/{id}")
  @patch update(@path id: string, @body body: ProductUpdate): Product;
  @route("/{id}")
  @delete delete(@path id: string): void;
}

@route("/services")
interface ServicesApi {
  @get list(): Service[];
  @post create(@body body: ServiceCreate): Service;
  @route("/{id}")
  @patch update(@path id: string, @body body: ServiceUpdate): Service;
}

@route("/people")
interface PeopleApi {
  @get list(): Person[];
  @post create(@body body: PersonCreate): Person;
  @route("/{id}")
  @patch update(@path id: string, @body body: PersonUpdate): Person;
}

@route("/technologies")
interface TechnologiesApi {
  @get list(): Technology[];
  @post create(@body body: TechnologyCreate): Technology;
  @route("/{id}")
  @patch update(@path id: string, @body body: TechnologyUpdate): Technology;
}

@route("/integrations")
interface IntegrationsApi {
  @get list(): Integration[];
  @post create(@body body: IntegrationCreate): Integration;
  @route("/{id}")
  @patch update(@path id: string, @body body: IntegrationUpdate): Integration;
}
