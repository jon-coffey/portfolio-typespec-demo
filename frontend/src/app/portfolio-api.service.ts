import { Injectable } from '@angular/core';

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
} from './portfolio-types';

@Injectable({ providedIn: 'root' })
export class PortfolioApiService {
  private readonly baseUrl = (globalThis as { __env?: { API_BASE_URL?: string } }).__env?.API_BASE_URL ?? 'http://localhost:8000';

  get graphQlUrl(): string {
    return `${this.baseUrl}/graphql`;
  }

  async updateProduct(productId: string, payload: ProductUpdateInput): Promise<Product> {
    return this.request<Product>(`/api/v1/products/${productId}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });
  }

  private async request<T>(path: string, init?: RequestInit): Promise<T> {
    const response = await fetch(`${this.baseUrl}${path}`, init);
    if (!response.ok) {
      throw new Error(`Request failed: ${response.status}`);
    }
    return response.json() as Promise<T>;
  }

  async listProducts(): Promise<Product[]> {
    return this.request<Product[]>('/api/v1/products');
  }

  async createProduct(payload: ProductCreateInput): Promise<Product> {
    return this.request<Product>('/api/v1/products', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });
  }

  async listServices(): Promise<Service[]> {
    return this.request<Service[]>('/api/v1/services');
  }

  async createService(payload: ServiceCreateInput): Promise<Service> {
    return this.request<Service>('/api/v1/services', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });
  }

  async updateService(serviceId: string, payload: ServiceUpdateInput): Promise<Service> {
    return this.request<Service>(`/api/v1/services/${serviceId}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });
  }

  async listPeople(): Promise<Person[]> {
    return this.request<Person[]>('/api/v1/people');
  }

  async createPerson(payload: PersonCreateInput): Promise<Person> {
    return this.request<Person>('/api/v1/people', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });
  }

  async updatePerson(personId: string, payload: PersonUpdateInput): Promise<Person> {
    return this.request<Person>(`/api/v1/people/${personId}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });
  }

  async listTechnologies(): Promise<Technology[]> {
    return this.request<Technology[]>('/api/v1/technologies');
  }

  async createTechnology(payload: TechnologyCreateInput): Promise<Technology> {
    return this.request<Technology>('/api/v1/technologies', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });
  }

  async updateTechnology(technologyId: string, payload: TechnologyUpdateInput): Promise<Technology> {
    return this.request<Technology>(`/api/v1/technologies/${technologyId}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });
  }

  async listIntegrations(): Promise<Integration[]> {
    return this.request<Integration[]>('/api/v1/integrations');
  }

  async createIntegration(payload: IntegrationCreateInput): Promise<Integration> {
    return this.request<Integration>('/api/v1/integrations', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });
  }

  async updateIntegration(integrationId: string, payload: IntegrationUpdateInput): Promise<Integration> {
    return this.request<Integration>(`/api/v1/integrations/${integrationId}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });
  }

  async graphqlQuery(query: string): Promise<unknown> {
    return this.request<unknown>('/graphql', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ query }),
    });
  }
}
