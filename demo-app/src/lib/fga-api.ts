/**
 * FGA API Client (Browser-side)
 * Calls the FGA API routes from the browser
 */

import type { CheckRequest, CheckResponse, Tuple } from '../types/fga';

/**
 * Check if a user has permission via API route
 */
export async function checkPermission(request: CheckRequest): Promise<CheckResponse & { explanation?: string }> {
  const startTime = Date.now();

  try {
    const response = await fetch('/api/fga/check', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(request),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Check failed');
    }

    const data = await response.json();
    return {
      allowed: data.allowed,
      latency: data.latency || (Date.now() - startTime),
      explanation: data.explanation,
    };
  } catch (error) {
    console.error('FGA check error:', error);
    return {
      allowed: false,
      latency: Date.now() - startTime,
    };
  }
}

/**
 * Get explanation text for a check operation (client-side)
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

/**
 * List all tuples via API route
 */
export async function listTuples(options?: {
  filterType?: string;
  groupBy?: string;
}): Promise<{ tuples: Tuple[]; count: number }> {
  const params = new URLSearchParams();
  if (options?.filterType) params.set('filterType', options.filterType);
  if (options?.groupBy) params.set('groupBy', options.groupBy);

  const url = `/api/fga/tuples/list${params.toString() ? '?' + params.toString() : ''}`;

  try {
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error('Failed to fetch tuples');
    }
    return await response.json();
  } catch (error) {
    console.error('List tuples error:', error);
    return { tuples: [], count: 0 };
  }
}

/**
 * Write tuples via API route
 */
export async function writeTuples(tuples: Tuple[]): Promise<{ success: boolean; written: number }> {
  try {
    const response = await fetch('/api/fga/tuples/write', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ tuples }),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Write failed');
    }

    return await response.json();
  } catch (error) {
    console.error('Write tuples error:', error);
    return { success: false, written: 0 };
  }
}

/**
 * Get user's relations from tuples (for decision tree)
 * Fetches actual tuples from FGA and extracts role memberships, assignments, ownership, etc.
 */
export async function getUserRelations(userId: string): Promise<{
  roles: string[];
  assignedParties: string[];
  ownedParties: string[];
  restrictedAccess: string[];
}> {
  const result = {
    roles: [] as string[],
    assignedParties: [] as string[],
    ownedParties: [] as string[],
    restrictedAccess: [] as string[],
  };

  try {
    // Fetch all tuples where this user is the subject
    const params = new URLSearchParams({ filterUser: userId });
    const response = await fetch(`/api/fga/tuples/list?${params.toString()}`);
    if (!response.ok) {
      throw new Error('Failed to fetch user tuples');
    }
    const data = await response.json();
    const tuples: Tuple[] = data.tuples || [];

    // Also fetch tuples where user is referenced via customer type
    const userName = userId.replace('user:', '');
    const customerParams = new URLSearchParams({ filterUser: `customer:${userName}-customer` });
    const customerResponse = await fetch(`/api/fga/tuples/list?${customerParams.toString()}`);
    if (customerResponse.ok) {
      const customerData = await customerResponse.json();
      tuples.push(...(customerData.tuples || []));
    }

    // Parse tuples to extract relations
    for (const tuple of tuples) {
      // Role membership: user:alice -> member -> role:business_getter
      if (tuple.relation === 'member' && tuple.object.startsWith('role:')) {
        result.roles.push(tuple.object.replace('role:', ''));
      }

      // Party assignee: user:alice -> assignee -> party:acme-corp
      if (tuple.relation === 'assignee' && tuple.object.startsWith('party:')) {
        result.assignedParties.push(tuple.object.replace('party:', ''));
      }

      // Party owner (via customer): customer:bob-customer -> owner -> party:globex-portal
      if (tuple.relation === 'owner' && tuple.object.startsWith('party:')) {
        result.ownedParties.push(tuple.object.replace('party:', ''));
      }

      // Restricted access: user:alice -> restricted_reader/restricted_writer -> party:acme-corp
      if ((tuple.relation === 'restricted_reader' || tuple.relation === 'restricted_writer') && tuple.object.startsWith('party:')) {
        const partyId = tuple.object.replace('party:', '');
        if (!result.restrictedAccess.includes(partyId)) {
          result.restrictedAccess.push(partyId);
        }
      }
    }

    return result;
  } catch (error) {
    console.error('Get user relations error:', error);
    return result;
  }
}

/**
 * Delete tuples via API route
 */
export async function deleteTuples(tuples: Tuple[]): Promise<{ success: boolean; deleted: number }> {
  try {
    const response = await fetch('/api/fga/tuples/delete', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ tuples }),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Delete failed');
    }

    return await response.json();
  } catch (error) {
    console.error('Delete tuples error:', error);
    return { success: false, deleted: 0 };
  }
}
