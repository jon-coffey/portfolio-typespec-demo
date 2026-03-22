export type LifecyclePhase = 'idea' | 'mvp' | 'growth' | 'mature';
export type TechnologyMaturity = 'adopt' | 'trial' | 'assess' | 'hold';
export type IntegrationType = 'api' | 'event' | 'batch';
export type ServiceType = 'shared' | 'administrative' | 'enablement';

export type WorkAssignment = {
  targetType: 'product' | 'service';
  targetId: string;
  allocationPercent: number;
};

export type Product = {
  id: string;
  name: string;
  slug: string;
  description?: string;
  targetMarket: string;
  vision?: string;
  lifecyclePhase: LifecyclePhase;
  ownerTeam?: string;
  languages: string[];
  metadata?: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
};

export type ProductCreateInput = {
  name: string;
  slug: string;
  description?: string;
  targetMarket: string;
  vision?: string;
  lifecyclePhase: LifecyclePhase;
  ownerTeam?: string;
  languages: string[];
  metadata?: Record<string, unknown>;
};

export type ProductUpdateInput = Partial<ProductCreateInput>;

export type Service = {
  id: string;
  name: string;
  slug: string;
  description?: string;
  serviceType: ServiceType;
  providedProductIds: string[];
  contributingProductIds: string[];
  createdAt: string;
  updatedAt: string;
};

export type ServiceCreateInput = {
  name: string;
  slug: string;
  description?: string;
  serviceType: ServiceType;
  providedProductIds: string[];
  contributingProductIds: string[];
};

export type ServiceUpdateInput = Partial<ServiceCreateInput>;

export type Person = {
  id: string;
  fullName: string;
  email: string;
  role: string;
  workAssignments: WorkAssignment[];
  createdAt: string;
};

export type PersonCreateInput = {
  fullName: string;
  email: string;
  role: string;
  workAssignments: WorkAssignment[];
};

export type PersonUpdateInput = Partial<PersonCreateInput>;

export type Technology = {
  id: string;
  name: string;
  category: string;
  maturity: TechnologyMaturity;
  productIds: string[];
};

export type TechnologyCreateInput = {
  name: string;
  category: string;
  maturity: TechnologyMaturity;
  productIds: string[];
};

export type TechnologyUpdateInput = Partial<TechnologyCreateInput>;

export type Integration = {
  id: string;
  sourceProductId: string;
  targetProductId: string;
  integrationType: IntegrationType;
  protocol: string;
  notes?: string;
};

export type IntegrationCreateInput = {
  sourceProductId: string;
  targetProductId: string;
  integrationType: IntegrationType;
  protocol: string;
  notes?: string;
};

export type IntegrationUpdateInput = Partial<IntegrationCreateInput>;
