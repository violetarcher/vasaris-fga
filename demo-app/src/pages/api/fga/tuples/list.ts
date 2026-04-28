/**
 * FGA Tuples List API Route
 * Returns all tuples from the FGA store
 */

import type { NextApiRequest, NextApiResponse } from 'next';
import { readTuples } from '../../../../lib/fga-client';
import type { Tuple } from '../../../../types/fga';

interface ListResponse {
  tuples: Tuple[];
  count: number;
  grouped?: Record<string, Tuple[]>;
}

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<ListResponse | { error: string }>
) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { groupBy, filterType, filterUser, filterRelation } = req.query;

  try {
    // Build filter from query params
    const filter: { user?: string; relation?: string; object?: string } = {};
    if (filterUser && typeof filterUser === 'string') {
      filter.user = filterUser;
    }
    if (filterRelation && typeof filterRelation === 'string') {
      filter.relation = filterRelation;
    }
    if (filterType && typeof filterType === 'string') {
      // Filter by object type prefix (e.g., "party:" for all party objects)
      filter.object = `${filterType}:`;
    }

    const result = await readTuples(Object.keys(filter).length > 0 ? filter : undefined);

    // If filterType was used, we need to filter client-side since FGA uses prefix matching
    let tuples = result.tuples;
    if (filterType && typeof filterType === 'string') {
      tuples = tuples.filter((t) => t.object.startsWith(`${filterType}:`));
    }

    // Optionally group by a field
    let grouped: Record<string, Tuple[]> | undefined;
    if (groupBy === 'object_type') {
      grouped = {};
      for (const tuple of tuples) {
        const objectType = tuple.object.split(':')[0];
        if (!grouped[objectType]) {
          grouped[objectType] = [];
        }
        grouped[objectType].push(tuple);
      }
    } else if (groupBy === 'relation') {
      grouped = {};
      for (const tuple of tuples) {
        if (!grouped[tuple.relation]) {
          grouped[tuple.relation] = [];
        }
        grouped[tuple.relation].push(tuple);
      }
    }

    return res.status(200).json({
      tuples,
      count: tuples.length,
      grouped,
    });
  } catch (error) {
    console.error('List tuples API error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}
