/**
 * FGA Tuples Delete API Route
 * Deletes tuples from the FGA store
 */

import type { NextApiRequest, NextApiResponse } from 'next';
import { writeTuples } from '../../../../lib/fga-client';
import type { Tuple } from '../../../../types/fga';

interface DeleteRequest {
  tuples: Tuple[];
}

interface DeleteResponse {
  success: boolean;
  deleted: number;
}

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<DeleteResponse | { error: string }>
) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { tuples } = req.body as DeleteRequest;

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
  }

  try {
    const success = await writeTuples({ deletes: tuples });

    if (success) {
      return res.status(200).json({
        success: true,
        deleted: tuples.length,
      });
    } else {
      return res.status(500).json({ error: 'Failed to delete tuples' });
    }
  } catch (error) {
    console.error('Delete tuples API error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}
