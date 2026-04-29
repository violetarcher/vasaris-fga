/**
 * FGA Client Wrapper
 * Provides a simple interface to OpenFGA for authorization checks
 */

import { OpenFgaClient, CredentialsMethod } from '@openfga/sdk';
import type {
  CheckRequest,
  CheckResponse,
  ListObjectsRequest,
  Tuple,
  TupleWriteRequest,
  TupleListResponse,
  Persona,
  Party,
  FieldGroup,
} from '../types/fga';

// Re-export types for convenience
export type { CheckRequest, CheckResponse, ListObjectsRequest, Tuple, Persona, Party, FieldGroup };

let _fgaClient: OpenFgaClient | null = null;

/**
 * Create and configure FGA client (singleton)
 */
export function createFgaClient(): OpenFgaClient {
  if (_fgaClient) return _fgaClient;

  const storeId = process.env.FGA_STORE_ID;
  const apiUrl = process.env.FGA_API_URL || 'https://api.us1.fga.dev';
  const clientId = process.env.FGA_CLIENT_ID;
  const clientSecret = process.env.FGA_CLIENT_SECRET;
  const modelId = process.env.FGA_MODEL_ID;

  if (!storeId) {
    throw new Error('FGA_STORE_ID environment variable is required');
  }

  const config: any = {
    apiUrl,
    storeId,
  };

  // Use specific model ID if provided (ensures consistency)
  if (modelId) {
    config.authorizationModelId = modelId;
  }

  // Add credentials if available
  if (clientId && clientSecret) {
    const apiTokenIssuer = process.env.FGA_API_TOKEN_ISSUER || 'auth.fga.dev';
    const apiAudience = process.env.FGA_API_AUDIENCE || 'https://api.us1.fga.dev/';

    config.credentials = {
      method: CredentialsMethod.ClientCredentials,
      config: {
        clientId,
        clientSecret,
        apiTokenIssuer,
        apiAudience,
      },
    };
  }

  _fgaClient = new OpenFgaClient(config);
  return _fgaClient;
}

/**
 * Check if a user has permission to perform an action on an object
 * Supports ABAC context and contextual tuples
 */
export async function check(request: CheckRequest): Promise<CheckResponse> {
  const client = createFgaClient();
  const startTime = Date.now();

  try {
    const checkBody: any = {
      user: request.user,
      relation: request.relation,
      object: request.object,
    };

    // Add ABAC context if provided
    if (request.context && Object.keys(request.context).length > 0) {
      checkBody.context = request.context;
    }

    // Add contextual tuples if provided
    if (request.contextualTuples && request.contextualTuples.length > 0) {
      checkBody.contextualTuples = request.contextualTuples.map((t) => ({
        user: t.user,
        relation: t.relation,
        object: t.object,
      }));
    }

    const response = await client.check(checkBody);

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
export async function listObjects(request: ListObjectsRequest): Promise<string[]> {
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
export async function batchCheck(requests: CheckRequest[]): Promise<CheckResponse[]> {
  // Note: In production, use FGA's batch check API for better performance
  // For POC, we'll do sequential checks
  const results = await Promise.all(requests.map((req) => check(req)));
  return results;
}

/**
 * Read all tuples from the store
 */
export async function readTuples(filter?: {
  user?: string;
  relation?: string;
  object?: string;
}): Promise<TupleListResponse> {
  const client = createFgaClient();

  try {
    const tuples: Tuple[] = [];
    let continuationToken: string | undefined;

    do {
      const response = await client.read(
        filter
          ? {
              user: filter.user,
              relation: filter.relation,
              object: filter.object,
            }
          : {},
        { continuationToken }
      );

      if (response.tuples) {
        for (const t of response.tuples) {
          if (t.key) {
            tuples.push({
              user: t.key.user,
              relation: t.key.relation,
              object: t.key.object,
              condition: t.key.condition,
            });
          }
        }
      }

      continuationToken = response.continuation_token;
    } while (continuationToken);

    return { tuples };
  } catch (error) {
    console.error('FGA read tuples error:', error);
    return { tuples: [] };
  }
}

/**
 * Write tuples to the store
 */
export async function writeTuples(request: TupleWriteRequest): Promise<boolean> {
  const client = createFgaClient();

  try {
    const body: any = {};

    if (request.writes && request.writes.length > 0) {
      body.writes = request.writes.map((t) => ({
        user: t.user,
        relation: t.relation,
        object: t.object,
        condition: t.condition,
      }));
    }

    if (request.deletes && request.deletes.length > 0) {
      body.deletes = request.deletes.map((t) => {
        const tuple: any = {
          user: t.user,
          relation: t.relation,
          object: t.object,
        };
        // For conditional tuples, include condition name in delete
        if (t.condition?.name) {
          tuple.condition = { name: t.condition.name };
        }
        return tuple;
      });
    }

    await client.write(body);
    return true;
  } catch (error) {
    console.error('FGA write tuples error:', error);
    return false;
  }
}

/**
 * Delete a single tuple
 */
export async function deleteTuple(tuple: Tuple): Promise<boolean> {
  return writeTuples({ deletes: [tuple] });
}

/**
 * Demo personas configuration
 * FIXED: userId values now match actual tuples in store.fga.yaml
 */
export const PERSONAS: Record<string, Persona> = {
  alice: {
    id: 'alice',
    name: 'Alice (Business Getter)',
    userId: 'user:alice',
    role: ['BUSINESS_GETTER'],
    description: 'Employee assigned to ACME Corp. Has CRUD on assigned parties, read-only on others.',
    color: '#3b82f6', // blue
  },
  bob: {
    id: 'bob',
    name: 'Bob (Portal Customer)',
    userId: 'user:bob',
    role: ['CUSTOMER'],
    description: 'External customer with portal access. Owns globex-portal party record for self-service.',
    color: '#10b981', // green
  },
  charlie: {
    id: 'charlie',
    name: 'Charlie (Super Admin)',
    userId: 'user:charlie',
    role: ['SUPER_ADMIN'],
    description: 'Administrator with full access. Can read confidential parties via restricted_reader.',
    color: '#ef4444', // red
  },
  dana: {
    id: 'dana',
    name: 'Dana (Bids + Marketplace)',
    userId: 'user:dana',
    role: ['BIDS', 'MARKETPLACE'],
    description: 'Employee assigned to Tech Startup. Multi-role user with BIDS + MARKETPLACE permissions.',
    color: '#8b5cf6', // purple
  },
  eve: {
    id: 'eve',
    name: 'Eve (Client Services)',
    userId: 'user:eve',
    role: ['CLIENT_SERVICES'],
    description: 'Client support representative with access to notes and phones',
    color: '#f59e0b', // amber
  },
  frank: {
    id: 'frank',
    name: 'Frank (Contractor)',
    userId: 'user:frank',
    role: ['TEMP_ACCESS'],
    description: 'External contractor with time-limited access to Tech Startup (expires 2026-06-01).',
    color: '#64748b', // slate
  },
};

/**
 * Sample parties for demo
 * Matches actual parties in store.fga.yaml
 */
export const SAMPLE_PARTIES: Party[] = [
  { id: 'acme-corp', name: 'ACME Corp', type: 'Business', confidential: false },
  { id: 'tech-startup', name: 'Tech Startup Inc', type: 'Business', confidential: false },
  { id: 'globex-portal', name: 'Globex Portal (Bob)', type: 'Individual', confidential: false },
  { id: 'confidential-client', name: 'Confidential Client', type: 'Business', confidential: true },
];

/**
 * Field groups for demonstration
 */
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

/**
 * Get explanation text for a check operation
 */
export function getCheckExplanation(request: CheckRequest): string {
  const { user, relation, object, context } = request;
  const parts: string[] = [];

  parts.push(`Checking if ${user} has ${relation} permission on ${object}`);

  if (context?.is_restricted !== undefined) {
    parts.push(`Context: is_restricted=${context.is_restricted}`);
    if (context.is_restricted) {
      parts.push('(ABAC condition may block access)');
    }
  }

  return parts.join('. ');
}
