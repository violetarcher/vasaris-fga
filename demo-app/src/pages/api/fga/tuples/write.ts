/**
 * FGA Tuples Write API Route
 * Creates new tuples in the FGA store
 */

import type { NextApiRequest, NextApiResponse } from 'next';
import { writeTuples } from '../../../../lib/fga-client';
import type { Tuple } from '../../../../types/fga';

interface WriteRequest {
  tuples: Tuple[];
}

interface WriteResponse {
  success: boolean;
  written: number;
}

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<WriteResponse | { error: string }>
) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { tuples } = req.body as WriteRequest;

  // Validate request
  if (!tuples || !Array.isArray(tuples) || tuples.length === 0) {
    return res.status(400).json({ error: 'Missing or invalid tuples array' });
  }

  // Validate each tuple
  for (const tuple of tuples) {
    if (!tuple.user || !tuple.relation || !tuple.object) {
      return res.status(400).json({
        error: 'Each tuple must have user, relation, and object fields',
      });
    }

    // Basic format validation
    if (!tuple.user.includes(':')) {
      return res.status(400).json({
        error: `Invalid user format: ${tuple.user}. Must be type:id (e.g., user:alice)`,
      });
    }
    if (!tuple.object.includes(':')) {
      return res.status(400).json({
        error: `Invalid object format: ${tuple.object}. Must be type:id (e.g., party:acme-corp)`,
      });
    }
  }

  try {
    const success = await writeTuples({ writes: tuples });

    if (success) {
      return res.status(200).json({
        success: true,
        written: tuples.length,
      });
    } else {
      return res.status(500).json({ error: 'Failed to write tuples' });
    }
  } catch (error) {
    console.error('Write tuples API error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}
