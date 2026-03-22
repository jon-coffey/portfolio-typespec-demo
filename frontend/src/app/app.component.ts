import { CommonModule } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';

import { PortfolioApiService } from './portfolio-api.service';
import {
  Integration,
  IntegrationCreateInput,
  IntegrationUpdateInput,
  Person,
  PersonCreateInput,
  PersonUpdateInput,
  Product,
  ProductCreateInput,
  ProductUpdateInput,
  Service,
  ServiceCreateInput,
  ServiceUpdateInput,
  Technology,
  TechnologyCreateInput,
  TechnologyUpdateInput,
  WorkAssignment,
} from './portfolio-types';

type ViewKey = 'products' | 'services' | 'people' | 'technologies' | 'integrations' | 'insights' | 'graphql';

type GraphNodeKind = 'focus' | 'product' | 'service' | 'person' | 'technology';

type GraphNode = {
  id: string;
  label: string;
  kind: GraphNodeKind;
  x: number;
  y: number;
};

type GraphEdge = {
  from: string;
  to: string;
  label: string;
};

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './app.component.html',
})
export class AppComponent {
  private readonly api = inject(PortfolioApiService);
  private readonly sanitizer = inject(DomSanitizer);

  readonly loading = signal(false);
  readonly submitting = signal(false);
  readonly error = signal<string | null>(null);

  readonly products = signal<Product[]>([]);
  readonly services = signal<Service[]>([]);
  readonly people = signal<Person[]>([]);
  readonly technologies = signal<Technology[]>([]);
  readonly integrations = signal<Integration[]>([]);

  readonly activeView = signal<ViewKey>('products');
  readonly showComposer = signal(false);
  readonly focusProductId = signal('');

  readonly productCount = computed(() => this.products().length);
  readonly serviceCount = computed(() => this.services().length);
  readonly peopleCount = computed(() => this.people().length);
  readonly technologiesCount = computed(() => this.technologies().length);
  readonly integrationsCount = computed(() => this.integrations().length);
  readonly totalAssignments = computed(() => this.people().reduce((sum, person) => sum + person.workAssignments.length, 0));
  readonly directProductAssignments = computed(() =>
    this.people().reduce(
      (sum, person) => sum + person.workAssignments.filter((assignment) => assignment.targetType === 'product').length,
      0,
    ),
  );
  readonly serviceAssignments = computed(() =>
    this.people().reduce(
      (sum, person) => sum + person.workAssignments.filter((assignment) => assignment.targetType === 'service').length,
      0,
    ),
  );

  readonly focusProduct = computed(() => this.products().find((product) => product.id === this.focusProductId()) ?? null);
  readonly focusProvidedServices = computed(() =>
    this.services().filter((service) => service.providedProductIds.includes(this.focusProductId())),
  );
  readonly focusContributingServices = computed(() =>
    this.services().filter((service) => service.contributingProductIds.includes(this.focusProductId())),
  );
  readonly focusOutgoingIntegrations = computed(() =>
    this.integrations().filter((integration) => integration.sourceProductId === this.focusProductId()),
  );
  readonly focusIncomingIntegrations = computed(() =>
    this.integrations().filter((integration) => integration.targetProductId === this.focusProductId()),
  );
  readonly focusTechnologies = computed(() =>
    this.technologies().filter((technology) => technology.productIds.includes(this.focusProductId())),
  );
  readonly focusPeople = computed(() => {
    const productId = this.focusProductId();
    if (!productId) {
      return [] as Array<{ person: Person; total: number; details: string[] }>;
    }

    const relatedServiceIds = new Set([
      ...this.focusProvidedServices().map((service) => service.id),
      ...this.focusContributingServices().map((service) => service.id),
    ]);

    return this.people()
      .map((person) => {
        const relevantAssignments = person.workAssignments.filter(
          (assignment) =>
            (assignment.targetType === 'product' && assignment.targetId === productId) ||
            (assignment.targetType === 'service' && relatedServiceIds.has(assignment.targetId)),
        );

        if (relevantAssignments.length === 0) {
          return null;
        }

        return {
          person,
          total: relevantAssignments.reduce((sum, assignment) => sum + assignment.allocationPercent, 0),
          details: relevantAssignments.map((assignment) => this.assignmentDisplayLabel(assignment)),
        };
      })
      .filter((entry): entry is { person: Person; total: number; details: string[] } => entry !== null)
      .sort((a, b) => b.total - a.total);
  });
  readonly insightGraph = computed(() => this.buildInsightGraph());

  readonly productDraft = signal<ProductCreateInput>({
    name: '',
    slug: '',
    description: '',
    targetMarket: '',
    vision: '',
    lifecyclePhase: 'mvp',
    ownerTeam: '',
    languages: ['TypeScript'],
    metadata: {},
  });
  readonly productLanguagesInput = signal('TypeScript');
  readonly productMetadataInput = signal('{}');

  readonly serviceDraft = signal<ServiceCreateInput>({
    name: '',
    slug: '',
    description: '',
    serviceType: 'shared',
    providedProductIds: [],
    contributingProductIds: [],
  });

  readonly personDraft = signal<PersonCreateInput>({
    fullName: '',
    email: '',
    role: '',
    workAssignments: [],
  });

  readonly technologyDraft = signal<TechnologyCreateInput>({
    name: '',
    category: '',
    maturity: 'trial',
    productIds: [],
  });

  readonly integrationDraft = signal<IntegrationCreateInput>({
    sourceProductId: '',
    targetProductId: '',
    integrationType: 'api',
    protocol: '',
    notes: '',
  });

  readonly graphqlQuery = signal(`query PortfolioReadModel {
  products {
    id
    name
    targetMarket
    lifecyclePhase
  }
  services {
    id
    name
    serviceType
  }
  people {
    id
    fullName
    role
    workAssignments {
      targetType
      targetId
      allocationPercent
    }
  }
}`);
  readonly graphqlResult = signal('Noch keine Query ausgeführt.');

  readonly graphQlUrl = this.api.graphQlUrl;
  readonly graphQlExplorerUrl: SafeResourceUrl = this.sanitizer.bypassSecurityTrustResourceUrl(this.graphQlUrl);

  readonly productEditId = signal<string | null>(null);
  readonly productEditDraft = signal<ProductUpdateInput | null>(null);
  readonly productEditLanguagesInput = signal('');
  readonly productEditMetadataInput = signal('{}');

  readonly serviceEditId = signal<string | null>(null);
  readonly serviceEditDraft = signal<ServiceUpdateInput | null>(null);

  readonly personEditId = signal<string | null>(null);
  readonly personEditDraft = signal<PersonUpdateInput | null>(null);

  readonly technologyEditId = signal<string | null>(null);
  readonly technologyEditDraft = signal<TechnologyUpdateInput | null>(null);

  readonly integrationEditId = signal<string | null>(null);
  readonly integrationEditDraft = signal<IntegrationUpdateInput | null>(null);

  constructor() {
    void this.refreshAll();
  }

  async refreshAll(): Promise<void> {
    this.loading.set(true);
    this.error.set(null);
    try {
      const [products, services, people, technologies, integrations] = await Promise.all([
        this.api.listProducts(),
        this.api.listServices(),
        this.api.listPeople(),
        this.api.listTechnologies(),
        this.api.listIntegrations(),
      ]);
      this.products.set(products);
      this.services.set(services);
      this.people.set(people);
      this.technologies.set(technologies);
      this.integrations.set(integrations);
      if (!this.focusProductId() && products.length > 0) {
        this.focusProductId.set(products[0].id);
      }
    } catch (e) {
      this.error.set('Portfolio-Daten konnten nicht geladen werden.');
      console.error(e);
    } finally {
      this.loading.set(false);
    }
  }

  updateProductDraft<K extends keyof ProductCreateInput>(key: K, value: ProductCreateInput[K]): void {
    this.productDraft.update((draft) => ({ ...draft, [key]: value }));
  }

  updateServiceDraft<K extends keyof ServiceCreateInput>(key: K, value: ServiceCreateInput[K]): void {
    this.serviceDraft.update((draft) => ({ ...draft, [key]: value }));
  }

  updatePersonDraft<K extends keyof PersonCreateInput>(key: K, value: PersonCreateInput[K]): void {
    this.personDraft.update((draft) => ({ ...draft, [key]: value }));
  }

  updateTechnologyDraft<K extends keyof TechnologyCreateInput>(key: K, value: TechnologyCreateInput[K]): void {
    this.technologyDraft.update((draft) => ({ ...draft, [key]: value }));
  }

  updateIntegrationDraft<K extends keyof IntegrationCreateInput>(key: K, value: IntegrationCreateInput[K]): void {
    this.integrationDraft.update((draft) => ({ ...draft, [key]: value }));
  }

  setActiveView(view: ViewKey): void {
    this.activeView.set(view);
  }

  toggleComposer(): void {
    this.showComposer.update((value) => !value);
  }

  setFocusProductId(productId: string): void {
    this.focusProductId.set(productId);
  }

  updateProductLanguages(raw: string): void {
    this.productLanguagesInput.set(raw);
    this.updateProductDraft(
      'languages',
      raw
        .split(',')
        .map((item) => item.trim())
        .filter((item) => item.length > 0),
    );
  }

  updateProductMetadata(raw: string): void {
    this.productMetadataInput.set(raw);
    try {
      const parsed = JSON.parse(raw) as Record<string, unknown>;
      this.updateProductDraft('metadata', parsed);
      this.error.set(null);
    } catch {
      this.error.set('Metadata muss valides JSON sein.');
    }
  }

  updateProductEdit<K extends keyof ProductUpdateInput>(key: K, value: ProductUpdateInput[K]): void {
    const current = this.productEditDraft();
    if (!current) {
      return;
    }
    this.productEditDraft.set({ ...current, [key]: value });
  }

  updateProductEditLanguages(raw: string): void {
    this.productEditLanguagesInput.set(raw);
    this.updateProductEdit(
      'languages',
      raw
        .split(',')
        .map((item) => item.trim())
        .filter((item) => item.length > 0),
    );
  }

  updateProductEditMetadata(raw: string): void {
    this.productEditMetadataInput.set(raw);
    try {
      const parsed = JSON.parse(raw) as Record<string, unknown>;
      this.updateProductEdit('metadata', parsed);
      this.error.set(null);
    } catch {
      this.error.set('Metadata muss valides JSON sein.');
    }
  }

  toggleServiceProvidedProduct(productId: string): void {
    const selected = new Set(this.serviceDraft().providedProductIds);
    if (selected.has(productId)) {
      selected.delete(productId);
    } else {
      selected.add(productId);
    }
    this.updateServiceDraft('providedProductIds', Array.from(selected));
  }

  toggleServiceContributingProduct(productId: string): void {
    const selected = new Set(this.serviceDraft().contributingProductIds);
    if (selected.has(productId)) {
      selected.delete(productId);
    } else {
      selected.add(productId);
    }
    this.updateServiceDraft('contributingProductIds', Array.from(selected));
  }

  toggleServiceEditProvidedProduct(productId: string): void {
    const current = this.serviceEditDraft();
    if (!current) {
      return;
    }
    const selected = new Set(current.providedProductIds ?? []);
    if (selected.has(productId)) {
      selected.delete(productId);
    } else {
      selected.add(productId);
    }
    this.serviceEditDraft.set({ ...current, providedProductIds: Array.from(selected) });
  }

  toggleServiceEditContributingProduct(productId: string): void {
    const current = this.serviceEditDraft();
    if (!current) {
      return;
    }
    const selected = new Set(current.contributingProductIds ?? []);
    if (selected.has(productId)) {
      selected.delete(productId);
    } else {
      selected.add(productId);
    }
    this.serviceEditDraft.set({ ...current, contributingProductIds: Array.from(selected) });
  }

  addPersonDraftAssignment(): void {
    const candidate = this.firstAvailableAssignment(this.personDraft().workAssignments);
    if (!candidate) {
      return;
    }
    this.updatePersonDraft('workAssignments', [...this.personDraft().workAssignments, candidate]);
  }

  removePersonDraftAssignment(index: number): void {
    this.updatePersonDraft(
      'workAssignments',
      this.personDraft().workAssignments.filter((_, idx) => idx !== index),
    );
  }

  updatePersonDraftAssignmentType(index: number, targetType: WorkAssignment['targetType']): void {
    const assignments = [...this.personDraft().workAssignments];
    const nextTargetId = this.availableAssignmentTargets(assignments, index, targetType)[0]?.id ?? '';
    assignments[index] = { ...assignments[index], targetType, targetId: nextTargetId };
    this.updatePersonDraft('workAssignments', assignments);
  }

  updatePersonDraftAssignmentTarget(index: number, targetId: string): void {
    const assignments = this.personDraft().workAssignments.map((assignment, idx) =>
      idx === index ? { ...assignment, targetId } : assignment,
    );
    this.updatePersonDraft('workAssignments', assignments);
  }

  updatePersonDraftAssignmentAllocation(index: number, raw: number): void {
    const assignments = this.personDraft().workAssignments.map((assignment, idx) =>
      idx === index ? { ...assignment, allocationPercent: this.normalizeAllocation(raw) } : assignment,
    );
    this.updatePersonDraft('workAssignments', assignments);
  }

  addPersonEditAssignment(): void {
    const current = this.personEditDraft();
    if (!current) {
      return;
    }
    const candidate = this.firstAvailableAssignment(current.workAssignments ?? []);
    if (!candidate) {
      return;
    }
    this.personEditDraft.set({ ...current, workAssignments: [...(current.workAssignments ?? []), candidate] });
  }

  removePersonEditAssignment(index: number): void {
    const current = this.personEditDraft();
    if (!current) {
      return;
    }
    this.personEditDraft.set({
      ...current,
      workAssignments: (current.workAssignments ?? []).filter((_, idx) => idx !== index),
    });
  }

  updatePersonEditAssignmentType(index: number, targetType: WorkAssignment['targetType']): void {
    const current = this.personEditDraft();
    if (!current) {
      return;
    }
    const assignments = [...(current.workAssignments ?? [])];
    const nextTargetId = this.availableAssignmentTargets(assignments, index, targetType)[0]?.id ?? '';
    assignments[index] = { ...assignments[index], targetType, targetId: nextTargetId };
    this.personEditDraft.set({ ...current, workAssignments: assignments });
  }

  updatePersonEditAssignmentTarget(index: number, targetId: string): void {
    const current = this.personEditDraft();
    if (!current) {
      return;
    }
    const assignments = (current.workAssignments ?? []).map((assignment, idx) =>
      idx === index ? { ...assignment, targetId } : assignment,
    );
    this.personEditDraft.set({ ...current, workAssignments: assignments });
  }

  updatePersonEditAssignmentAllocation(index: number, raw: number): void {
    const current = this.personEditDraft();
    if (!current) {
      return;
    }
    const assignments = (current.workAssignments ?? []).map((assignment, idx) =>
      idx === index ? { ...assignment, allocationPercent: this.normalizeAllocation(raw) } : assignment,
    );
    this.personEditDraft.set({ ...current, workAssignments: assignments });
  }

  toggleTechnologyProduct(productId: string): void {
    const selected = new Set(this.technologyDraft().productIds);
    if (selected.has(productId)) {
      selected.delete(productId);
    } else {
      selected.add(productId);
    }
    this.updateTechnologyDraft('productIds', Array.from(selected));
  }

  toggleTechnologyEditProduct(productId: string): void {
    const current = this.technologyEditDraft();
    if (!current) {
      return;
    }
    const selected = new Set(current.productIds ?? []);
    if (selected.has(productId)) {
      selected.delete(productId);
    } else {
      selected.add(productId);
    }
    this.technologyEditDraft.set({ ...current, productIds: Array.from(selected) });
  }

  startEditProduct(product: Product): void {
    this.productEditId.set(product.id);
    this.productEditDraft.set({
      name: product.name,
      slug: product.slug,
      description: product.description ?? '',
      targetMarket: product.targetMarket,
      vision: product.vision ?? '',
      lifecyclePhase: product.lifecyclePhase,
      ownerTeam: product.ownerTeam ?? '',
      languages: product.languages,
      metadata: product.metadata ?? {},
    });
    this.productEditLanguagesInput.set(product.languages.join(', '));
    this.productEditMetadataInput.set(JSON.stringify(product.metadata ?? {}, null, 2));
  }

  cancelEditProduct(): void {
    this.productEditId.set(null);
    this.productEditDraft.set(null);
    this.productEditLanguagesInput.set('');
    this.productEditMetadataInput.set('{}');
  }

  startEditService(service: Service): void {
    this.serviceEditId.set(service.id);
    this.serviceEditDraft.set({
      name: service.name,
      slug: service.slug,
      description: service.description ?? '',
      serviceType: service.serviceType,
      providedProductIds: [...service.providedProductIds],
      contributingProductIds: [...service.contributingProductIds],
    });
  }

  cancelEditService(): void {
    this.serviceEditId.set(null);
    this.serviceEditDraft.set(null);
  }

  updateServiceEdit<K extends keyof ServiceUpdateInput>(key: K, value: ServiceUpdateInput[K]): void {
    const current = this.serviceEditDraft();
    if (!current) {
      return;
    }
    this.serviceEditDraft.set({ ...current, [key]: value });
  }

  startEditPerson(person: Person): void {
    this.personEditId.set(person.id);
    this.personEditDraft.set({
      fullName: person.fullName,
      email: person.email,
      role: person.role,
      workAssignments: person.workAssignments.map((assignment) => ({ ...assignment })),
    });
  }

  cancelEditPerson(): void {
    this.personEditId.set(null);
    this.personEditDraft.set(null);
  }

  updatePersonEdit<K extends keyof PersonUpdateInput>(key: K, value: PersonUpdateInput[K]): void {
    const current = this.personEditDraft();
    if (!current) {
      return;
    }
    this.personEditDraft.set({ ...current, [key]: value });
  }

  startEditTechnology(technology: Technology): void {
    this.technologyEditId.set(technology.id);
    this.technologyEditDraft.set({
      name: technology.name,
      category: technology.category,
      maturity: technology.maturity,
      productIds: [...technology.productIds],
    });
  }

  cancelEditTechnology(): void {
    this.technologyEditId.set(null);
    this.technologyEditDraft.set(null);
  }

  updateTechnologyEdit<K extends keyof TechnologyUpdateInput>(key: K, value: TechnologyUpdateInput[K]): void {
    const current = this.technologyEditDraft();
    if (!current) {
      return;
    }
    this.technologyEditDraft.set({ ...current, [key]: value });
  }

  startEditIntegration(integration: Integration): void {
    this.integrationEditId.set(integration.id);
    this.integrationEditDraft.set({
      sourceProductId: integration.sourceProductId,
      targetProductId: integration.targetProductId,
      integrationType: integration.integrationType,
      protocol: integration.protocol,
      notes: integration.notes ?? '',
    });
  }

  cancelEditIntegration(): void {
    this.integrationEditId.set(null);
    this.integrationEditDraft.set(null);
  }

  updateIntegrationEdit<K extends keyof IntegrationUpdateInput>(key: K, value: IntegrationUpdateInput[K]): void {
    const current = this.integrationEditDraft();
    if (!current) {
      return;
    }
    this.integrationEditDraft.set({ ...current, [key]: value });
  }

  async createProduct(): Promise<void> {
    const payload = this.productDraft();
    if (!payload.name || !payload.slug || !payload.targetMarket) {
      this.error.set('Bitte Name, Slug und Target Market ausfüllen.');
      return;
    }

    this.submitting.set(true);
    this.error.set(null);
    try {
      await this.api.createProduct(payload);
      this.productDraft.set({
        name: '',
        slug: '',
        description: '',
        targetMarket: '',
        vision: '',
        lifecyclePhase: 'mvp',
        ownerTeam: '',
        languages: ['TypeScript'],
        metadata: {},
      });
      this.productLanguagesInput.set('TypeScript');
      this.productMetadataInput.set('{}');
      await this.refreshAll();
    } catch (e) {
      this.error.set('Produkt konnte nicht erstellt werden.');
      console.error(e);
    } finally {
      this.submitting.set(false);
    }
  }

  async createService(): Promise<void> {
    const payload = this.serviceDraft();
    if (!payload.name || !payload.slug) {
      this.error.set('Bitte Name und Slug für den Service angeben.');
      return;
    }

    this.submitting.set(true);
    this.error.set(null);
    try {
      await this.api.createService(payload);
      this.serviceDraft.set({
        name: '',
        slug: '',
        description: '',
        serviceType: 'shared',
        providedProductIds: [],
        contributingProductIds: [],
      });
      await this.refreshAll();
    } catch (e) {
      this.error.set('Service konnte nicht erstellt werden.');
      console.error(e);
    } finally {
      this.submitting.set(false);
    }
  }

  async createPerson(): Promise<void> {
    const payload = this.personDraft();
    if (!payload.fullName || !payload.email || !payload.role) {
      this.error.set('Bitte Full Name, E-Mail und Rolle angeben.');
      return;
    }

    const validationError = this.validateWorkAssignments(payload.workAssignments);
    if (validationError) {
      this.error.set(validationError);
      return;
    }

    this.submitting.set(true);
    this.error.set(null);
    try {
      await this.api.createPerson(payload);
      this.personDraft.set({ fullName: '', email: '', role: '', workAssignments: [] });
      await this.refreshAll();
    } catch (e) {
      this.error.set('Person konnte nicht erstellt werden.');
      console.error(e);
    } finally {
      this.submitting.set(false);
    }
  }

  async createTechnology(): Promise<void> {
    const payload = this.technologyDraft();
    if (!payload.name || !payload.category) {
      this.error.set('Bitte Name und Kategorie angeben.');
      return;
    }

    this.submitting.set(true);
    this.error.set(null);
    try {
      await this.api.createTechnology(payload);
      this.technologyDraft.set({ name: '', category: '', maturity: 'trial', productIds: [] });
      await this.refreshAll();
    } catch (e) {
      this.error.set('Technologie konnte nicht erstellt werden.');
      console.error(e);
    } finally {
      this.submitting.set(false);
    }
  }

  async createIntegration(): Promise<void> {
    const payload = this.integrationDraft();
    if (!payload.sourceProductId || !payload.targetProductId || !payload.protocol) {
      this.error.set('Bitte Source, Target und Protokoll angeben.');
      return;
    }

    this.submitting.set(true);
    this.error.set(null);
    try {
      await this.api.createIntegration(payload);
      this.integrationDraft.set({
        sourceProductId: '',
        targetProductId: '',
        integrationType: 'api',
        protocol: '',
        notes: '',
      });
      await this.refreshAll();
    } catch (e) {
      this.error.set('Integration konnte nicht erstellt werden.');
      console.error(e);
    } finally {
      this.submitting.set(false);
    }
  }

  async saveProductEdit(): Promise<void> {
    const productId = this.productEditId();
    const payload = this.productEditDraft();
    if (!productId || !payload) {
      return;
    }

    this.submitting.set(true);
    this.error.set(null);
    try {
      await this.api.updateProduct(productId, payload);
      this.cancelEditProduct();
      await this.refreshAll();
    } catch (e) {
      this.error.set('Produkt konnte nicht aktualisiert werden.');
      console.error(e);
    } finally {
      this.submitting.set(false);
    }
  }

  async saveServiceEdit(): Promise<void> {
    const serviceId = this.serviceEditId();
    const payload = this.serviceEditDraft();
    if (!serviceId || !payload) {
      return;
    }

    this.submitting.set(true);
    this.error.set(null);
    try {
      await this.api.updateService(serviceId, payload);
      this.cancelEditService();
      await this.refreshAll();
    } catch (e) {
      this.error.set('Service konnte nicht aktualisiert werden.');
      console.error(e);
    } finally {
      this.submitting.set(false);
    }
  }

  async savePersonEdit(): Promise<void> {
    const personId = this.personEditId();
    const payload = this.personEditDraft();
    if (!personId || !payload) {
      return;
    }

    const validationError = this.validateWorkAssignments(payload.workAssignments ?? []);
    if (validationError) {
      this.error.set(validationError);
      return;
    }

    this.submitting.set(true);
    this.error.set(null);
    try {
      await this.api.updatePerson(personId, payload);
      this.cancelEditPerson();
      await this.refreshAll();
    } catch (e) {
      this.error.set('Person konnte nicht aktualisiert werden.');
      console.error(e);
    } finally {
      this.submitting.set(false);
    }
  }

  async saveTechnologyEdit(): Promise<void> {
    const technologyId = this.technologyEditId();
    const payload = this.technologyEditDraft();
    if (!technologyId || !payload) {
      return;
    }

    this.submitting.set(true);
    this.error.set(null);
    try {
      await this.api.updateTechnology(technologyId, payload);
      this.cancelEditTechnology();
      await this.refreshAll();
    } catch (e) {
      this.error.set('Technologie konnte nicht aktualisiert werden.');
      console.error(e);
    } finally {
      this.submitting.set(false);
    }
  }

  async saveIntegrationEdit(): Promise<void> {
    const integrationId = this.integrationEditId();
    const payload = this.integrationEditDraft();
    if (!integrationId || !payload) {
      return;
    }

    this.submitting.set(true);
    this.error.set(null);
    try {
      await this.api.updateIntegration(integrationId, payload);
      this.cancelEditIntegration();
      await this.refreshAll();
    } catch (e) {
      this.error.set('Integration konnte nicht aktualisiert werden.');
      console.error(e);
    } finally {
      this.submitting.set(false);
    }
  }

  async runGraphqlQuery(): Promise<void> {
    this.submitting.set(true);
    this.error.set(null);
    try {
      const result = await this.api.graphqlQuery(this.graphqlQuery());
      this.graphqlResult.set(JSON.stringify(result, null, 2));
    } catch (e) {
      this.error.set('GraphQL Query fehlgeschlagen.');
      console.error(e);
    } finally {
      this.submitting.set(false);
    }
  }

  productNameById(productId: string): string {
    const product = this.products().find((item) => item.id === productId);
    return product ? product.name : productId;
  }

  serviceNameById(serviceId: string): string {
    const service = this.services().find((item) => item.id === serviceId);
    return service ? `Service: ${service.name}` : serviceId;
  }

  targetName(targetType: WorkAssignment['targetType'], targetId: string): string {
    return targetType === 'product' ? this.productNameById(targetId) : this.serviceNameById(targetId);
  }

  assignmentDisplayLabel(assignment: WorkAssignment): string {
    return `${this.targetName(assignment.targetType, assignment.targetId)} (${assignment.allocationPercent}%)`;
  }

  workAssignmentSummary(person: Person): string {
    if (person.workAssignments.length === 0) {
      return '–';
    }
    return person.workAssignments.map((assignment) => this.assignmentDisplayLabel(assignment)).join(', ');
  }

  workAssignmentTotal(assignments: WorkAssignment[]): number {
    return assignments.reduce((sum, assignment) => sum + assignment.allocationPercent, 0);
  }

  availableAssignmentTargets(
    assignments: WorkAssignment[],
    index: number,
    targetType: WorkAssignment['targetType'],
  ): Array<{ id: string; label: string }> {
    const usedIds = new Set(
      assignments
        .filter((assignment, idx) => idx !== index && assignment.targetType === targetType)
        .map((assignment) => assignment.targetId),
    );

    if (targetType === 'product') {
      return this.products()
        .filter((product) => !usedIds.has(product.id) || assignments[index]?.targetId === product.id)
        .map((product) => ({ id: product.id, label: product.name }));
    }

    return this.services()
      .filter((service) => !usedIds.has(service.id) || assignments[index]?.targetId === service.id)
      .map((service) => ({ id: service.id, label: `Service: ${service.name}` }));
  }

  joinNames(productIds: string[]): string {
    return productIds.map((id) => this.productNameById(id)).join(', ');
  }

  joinServicesProviding(productId: string): string {
    const names = this.services()
      .filter((service) => service.providedProductIds.includes(productId))
      .map((service) => `Service: ${service.name}`);
    return names.length ? names.join(', ') : '–';
  }

  joinServicesContributing(productId: string): string {
    const names = this.services()
      .filter((service) => service.contributingProductIds.includes(productId))
      .map((service) => `Service: ${service.name}`);
    return names.length ? names.join(', ') : '–';
  }

  joinProvidedProducts(service: Service): string {
    return service.providedProductIds.length ? this.joinNames(service.providedProductIds) : '–';
  }

  joinContributingProducts(service: Service): string {
    return service.contributingProductIds.length ? this.joinNames(service.contributingProductIds) : '–';
  }

  focusOutgoingIntegrationNames(): string {
    const names = this.focusOutgoingIntegrations().map((item) => this.productNameById(item.targetProductId));
    return names.length ? names.join(', ') : '–';
  }

  focusIncomingIntegrationNames(): string {
    const names = this.focusIncomingIntegrations().map((item) => this.productNameById(item.sourceProductId));
    return names.length ? names.join(', ') : '–';
  }

  focusPeopleSummary(): string {
    const names = this.focusPeople().map((entry) => `${entry.person.fullName} (${entry.total}%)`);
    return names.length ? names.join(', ') : '–';
  }

  focusTechnologyNames(): string {
    const names = this.focusTechnologies().map((item) => item.name);
    return names.length ? names.join(', ') : '–';
  }

  graphNodeById(nodeId: string): GraphNode | null {
    return this.insightGraph().nodes.find((node) => node.id === nodeId) ?? null;
  }

  graphEdgeCenterX(edge: GraphEdge): number {
    const fromNode = this.graphNodeById(edge.from);
    const toNode = this.graphNodeById(edge.to);
    if (!fromNode || !toNode) {
      return 0;
    }
    return (fromNode.x + toNode.x) / 2;
  }

  graphEdgeCenterY(edge: GraphEdge): number {
    const fromNode = this.graphNodeById(edge.from);
    const toNode = this.graphNodeById(edge.to);
    if (!fromNode || !toNode) {
      return 0;
    }
    return (fromNode.y + toNode.y) / 2;
  }

  isServiceProvidedProductSelected(productId: string): boolean {
    return this.serviceDraft().providedProductIds.includes(productId);
  }

  isServiceContributingProductSelected(productId: string): boolean {
    return this.serviceDraft().contributingProductIds.includes(productId);
  }

  isServiceEditProvidedProductSelected(productId: string): boolean {
    return this.serviceEditDraft()?.providedProductIds?.includes(productId) ?? false;
  }

  isServiceEditContributingProductSelected(productId: string): boolean {
    return this.serviceEditDraft()?.contributingProductIds?.includes(productId) ?? false;
  }

  isTechnologyProductSelected(productId: string): boolean {
    return this.technologyDraft().productIds.includes(productId);
  }

  isTechnologyEditProductSelected(productId: string): boolean {
    return this.technologyEditDraft()?.productIds?.includes(productId) ?? false;
  }

  setGraphqlQuery(value: string): void {
    this.graphqlQuery.set(value);
  }

  clearError(): void {
    this.error.set(null);
  }

  private normalizeAllocation(value: number): number {
    if (!Number.isFinite(value)) {
      return 1;
    }
    return Math.max(1, Math.min(100, Math.round(value)));
  }

  private firstAvailableAssignment(assignments: WorkAssignment[]): WorkAssignment | null {
    const productCandidate = this.availableAssignmentTargets(assignments, assignments.length, 'product')[0];
    if (productCandidate) {
      return { targetType: 'product', targetId: productCandidate.id, allocationPercent: 10 };
    }

    const serviceCandidate = this.availableAssignmentTargets(assignments, assignments.length, 'service')[0];
    if (serviceCandidate) {
      return { targetType: 'service', targetId: serviceCandidate.id, allocationPercent: 10 };
    }

    return null;
  }

  private validateWorkAssignments(assignments: WorkAssignment[]): string | null {
    if (assignments.length === 0) {
      return 'Bitte mindestens eine Zuordnung zu Produkt oder Service anlegen.';
    }

    const seen = new Set<string>();
    let total = 0;

    for (const assignment of assignments) {
      if (!assignment.targetId) {
        return 'Bitte in jeder Zuordnung ein Ziel wählen.';
      }

      const key = `${assignment.targetType}:${assignment.targetId}`;
      if (seen.has(key)) {
        return 'Zuordnungen dürfen pro Person nicht doppelt sein.';
      }
      seen.add(key);

      if (assignment.allocationPercent < 1 || assignment.allocationPercent > 100) {
        return 'Allocation muss zwischen 1 und 100 liegen.';
      }

      total += assignment.allocationPercent;
    }

    if (total > 100) {
      return 'Gesamtauslastung einer Person darf 100% nicht überschreiten.';
    }

    return null;
  }

  private buildInsightGraph(): { nodes: GraphNode[]; edges: GraphEdge[]; viewBox: string } {
    const focusProduct = this.focusProduct();
    const nodes: GraphNode[] = [];
    const edges: GraphEdge[] = [];

    if (!focusProduct) {
      return { nodes, edges, viewBox: '0 0 900 500' };
    }

    nodes.push({ id: `product:${focusProduct.id}`, label: focusProduct.name, kind: 'focus', x: 450, y: 230 });

    const placeVertical = (count: number, x: number, startY: number, gap: number): number[] =>
      Array.from({ length: count }, (_, index) => startY + index * gap);

    const providedServices = this.focusProvidedServices();
    const contributingServices = this.focusContributingServices();
    const serviceYs = placeVertical(providedServices.length + contributingServices.length, 180, 80, 78);
    [...providedServices, ...contributingServices].forEach((service, index) => {
      nodes.push({ id: `service:${service.id}`, label: `Service: ${service.name}`, kind: 'service', x: 180, y: serviceYs[index] });
      edges.push({
        from: `service:${service.id}`,
        to: `product:${focusProduct.id}`,
        label: providedServices.some((item) => item.id === service.id) ? 'provides' : 'contributes',
      });
    });

    const people = this.focusPeople();
    const peopleXs = placeVertical(people.length, 160, 110, 120);
    people.forEach((entry, index) => {
      nodes.push({ id: `person:${entry.person.id}`, label: entry.person.fullName, kind: 'person', x: peopleXs[index], y: 40 });
      const direct = entry.person.workAssignments.some(
        (assignment) => assignment.targetType === 'product' && assignment.targetId === focusProduct.id,
      );
      if (direct) {
        edges.push({ from: `person:${entry.person.id}`, to: `product:${focusProduct.id}`, label: `${entry.total}%` });
      }
      entry.person.workAssignments
        .filter((assignment) => assignment.targetType === 'service')
        .forEach((assignment) => {
          if (providedServices.some((service) => service.id === assignment.targetId) || contributingServices.some((service) => service.id === assignment.targetId)) {
            edges.push({ from: `person:${entry.person.id}`, to: `service:${assignment.targetId}`, label: `${assignment.allocationPercent}%` });
          }
        });
    });

    const relatedProducts = [
      ...this.focusOutgoingIntegrations().map((integration) => integration.targetProductId),
      ...this.focusIncomingIntegrations().map((integration) => integration.sourceProductId),
    ].filter((productId, index, all) => all.indexOf(productId) === index);
    const relatedProductYs = placeVertical(relatedProducts.length, 720, 110, 110);
    relatedProducts.forEach((productId, index) => {
      nodes.push({ id: `related-product:${productId}`, label: this.productNameById(productId), kind: 'product', x: 720, y: relatedProductYs[index] });
      const outgoing = this.focusOutgoingIntegrations().some((integration) => integration.targetProductId === productId);
      edges.push({
        from: outgoing ? `product:${focusProduct.id}` : `related-product:${productId}`,
        to: outgoing ? `related-product:${productId}` : `product:${focusProduct.id}`,
        label: outgoing ? 'integrates' : 'incoming',
      });
    });

    const technologies = this.focusTechnologies();
    const technologyXs = placeVertical(technologies.length, 210, 150, 120);
    technologies.forEach((technology, index) => {
      nodes.push({ id: `technology:${technology.id}`, label: technology.name, kind: 'technology', x: technologyXs[index], y: 430 });
      edges.push({ from: `technology:${technology.id}`, to: `product:${focusProduct.id}`, label: 'used' });
    });

    return { nodes, edges, viewBox: '0 0 900 500' };
  }
}
