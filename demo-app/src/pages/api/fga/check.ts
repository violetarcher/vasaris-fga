/**
 * FGA Check API Route
 * Server-side authorization check with ABAC context support
 */

import type { NextApiRequest, NextApiResponse } from 'next';
import { check, getCheckExplanation } from '../../../lib/fga-client';
import type { CheckRequest, Tuple } from '../../../types/fga';

interface CheckApiRequest {
  user: string;
  relation: string;
  object: string;
  context?: Record<string, any>;
  contextualTuples?: Tuple[];
}

interface CheckApiResponse {
  allowed: boolean;
  latency: number;
  explanation: string;
  request: CheckApiRequest;
}

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<CheckApiResponse | { error: string }>
) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { user, relation, object, context, contextualTuples } = req.body as CheckApiRequest;

  // Validate required fields
  if (!user || !relation || !object) {
    return res.status(400).json({ error: 'Missing required fields: user, relation, object' });
  }

  try {
    const checkRequest: CheckRequest = {
      user,
      relation,
      object,
      context,
      contextualTuples,
    };

    const response = await check(checkRequest);
    const explanation = getCheckExplanation(checkRequest);

    return res.status(200).json({
      allowed: response.allowed,
      latency: response.latency || 0,
      explanation,
      request: { user, relation, object, context, contextualTuples },
    });
  } catch (error) {
    console.error('Check API error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}
