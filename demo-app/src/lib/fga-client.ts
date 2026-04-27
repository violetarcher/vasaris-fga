/**
 * FGA Client Wrapper
 * Provides a simple interface to OpenFGA for authorization checks
 */

import { OpenFgaClient, CredentialsMethod } from '@auth0/fga';

export interface CheckRequest {
  user: string;
  relation: string;
  object: string;
  context?: Record<string, any>;
}

export interface CheckResponse {
  allowed: boolean;
  latency?: number;
}

export interface ListObjectsRequest {
  user: string;
  relation: string;
  type: string;
}

/**
 * Create and configure FGA client
 */
export function createFgaClient() {
  const storeId = process.env.FGA_STORE_ID;
  const apiUrl = process.env.FGA_API_URL || 'https://api.us1.fga.dev';
  const clientId = process.env.FGA_CLIENT_ID;
  const clientSecret = process.env.FGA_CLIENT_SECRET;

  if (!storeId) {
    throw new Error('FGA_STORE_ID environment variable is required');
  }

  const config: any = {
    apiUrl,
    storeId,
  };

  // Add credentials if available
  if (clientId && clientSecret) {
    config.credentials = {
      method: CredentialsMethod.ClientCredentials,
      config: {
        clientId,
        clientSecret,
        apiTokenIssuer: apiUrl,
      },
    };
  }

  return new OpenFgaClient(config);
}

/**
 * Check if a user has permission to perform an action on an object
 */
export async function check(request: CheckRequest): Promise<CheckResponse> {
  const client = createFgaClient();
  const startTime = Date.now();

  try {
    const response = await client.check({
      user: request.user,
      relation: request.relation,
      object: request.object,
      contextualTuples: request.context?.tuples || [],
    });

    const latency = Date.now() - startTime;

    return {
      allowed: response.allowed || false,
      latency,
    };
  } catch (error) {
    console.error('FGA check error:', error);
    // Return denied on error (fail closed)
    return {
      allowed: false,
      latency: Date.now() - startTime,
    };
  }
}

/**
 * List objects of a given type that a user can access
 */
export async function listObjects(
  request: ListObjectsRequest
): Promise<string[]> {
  const client = createFgaClient();

  try {
    const response = await client.listObjects({
      user: request.user,
      relation: request.relation,
      type: request.type,
    });

    return response.objects || [];
  } catch (error) {
    console.error('FGA listObjects error:', error);
    return [];
  }
}

/**
 * Batch check multiple permissions
 */
export async function batchCheck(
  requests: CheckRequest[]
): Promise<CheckResponse[]> {
  // Note: In production, use FGA's batch check API for better performance
  // For POC, we'll do sequential checks
  const results = await Promise.all(requests.map((req) => check(req)));
  return results;
}

/**
 * Demo personas configuration
 */
export interface Persona {
  id: string;
  name: string;
  userId: string;
  role: string[];
  description: string;
  color: string;
}

export const PERSONAS: Record<string, Persona> = {
  alice: {
    id: 'alice',
    name: 'Alice (Business Getter)',
    userId: 'user:alice@example.com',
    role: ['BUSINESS_GETTER'],
    description: 'Standard employee who can read most party data, limited write access',
    color: '#3b82f6', // blue
  },
  bob: {
    id: 'bob',
    name: 'Bob (Customer)',
    userId: 'customer:12345',
    role: ['CUSTOMER'],
    description: 'Customer user who owns party:12345, self-access only',
    color: '#10b981', // green
  },
  charlie: {
    id: 'charlie',
    name: 'Charlie (Super Admin)',
    userId: 'user:charlie@example.com',
    role: ['SUPER_ADMIN'],
    description: 'Administrator with full access to everything',
    color: '#ef4444', // red
  },
  dana: {
    id: 'dana',
    name: 'Dana (Bids + Marketplace)',
    userId: 'user:dana@example.com',
    role: ['BIDS', 'MARKETPLACE'],
    description: 'Multi-role user with additive permissions from both roles',
    color: '#8b5cf6', // purple
  },
  eve: {
    id: 'eve',
    name: 'Eve (Client Services)',
    userId: 'user:eve@example.com',
    role: ['CLIENT_SERVICES'],
    description: 'Client support representative with support team access',
    color: '#f59e0b', // amber
  },
};

/**
 * Sample parties for demo
 */
export interface Party {
  id: string;
  name: string;
  type: string;
  confidential: boolean;
}

export const SAMPLE_PARTIES: Party[] = [
  { id: 'acme-corp', name: 'ACME Corp', type: 'Business', confidential: false },
  { id: 'tech-startup-inc', name: 'Tech Startup Inc', type: 'Business', confidential: false },
  { id: 'global-retail-co', name: 'Global Retail Co', type: 'Business', confidential: false },
  { id: 'financial-services-ltd', name: 'Financial Services Ltd', type: 'Business', confidential: false },
  { id: 'confidential-client-a', name: 'Confidential Client A', type: 'Business', confidential: true },
  { id: 'confidential-client-b', name: 'Confidential Client B', type: 'Business', confidential: true },
  { id: 'manufacturing-corp', name: 'Manufacturing Corp', type: 'Business', confidential: false },
  { id: 'consulting-group', name: 'Consulting Group', type: 'Business', confidential: false },
  { id: 'healthcare-provider', name: 'Healthcare Provider', type: 'Business', confidential: false },
  { id: '12345', name: "Bob's Personal Account", type: 'Individual', confidential: false },
];

/**
 * Field groups for demonstration
 */
export interface FieldGroup {
  id: string;
  name: string;
  sensitivity: 'public' | 'standard' | 'sensitive';
  fields: string[];
}

export const PARTY_FIELD_GROUPS: FieldGroup[] = [
  {
    id: 'public',
    name: 'Public Fields',
    sensitivity: 'public',
    fields: ['ID', 'Name', 'Type'],
  },
  {
    id: 'standard',
    name: 'Standard Fields',
    sensitivity: 'standard',
    fields: ['Address', 'Phone', 'Email', 'Contact Person'],
  },
  {
    id: 'sensitive',
    name: 'Sensitive Fields',
    sensitivity: 'sensitive',
    fields: ['SSN', 'Tax ID', 'Credit Score', 'Bank Account'],
  },
];
