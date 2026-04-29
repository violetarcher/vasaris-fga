/**
 * Scenario Runner Library
 * Parses and executes test scenarios from store.fga.yaml
 */

import type { TestScenario, TestCheck } from '../types/fga';

// Pre-defined test scenarios matching store.fga.yaml
export const TEST_SCENARIOS: TestScenario[] = [
  {
    name: '1. Assignee - Employee assigned to specific parties',
    checks: [
      {
        user: 'user:alice',
        object: 'party:acme-corp',
        context: { is_restricted: false },
        assertions: { can_read: true, can_write: true },
      },
      {
        user: 'user:alice',
        object: 'party:tech-startup',
        context: { is_restricted: false },
        assertions: { can_read: true, can_write: false },
      },
      {
        user: 'user:dana',
        object: 'party:tech-startup',
        context: { is_restricted: false },
        assertions: { can_read: true, can_write: true },
      },
      {
        user: 'user:dana',
        object: 'bidding_agent:ba-tech-001',
        context: { is_restricted: false },
        assertions: { can_read: true, can_write: true },
      },
    ],
  },
  {
    name: '2. RBAC - Global role grants via resource_type',
    checks: [
      {
        user: 'user:charlie',
        object: 'party:acme-corp',
        context: { is_restricted: false },
        assertions: { can_read: true, can_write: true },
      },
      {
        user: 'user:alice',
        object: 'party:tech-startup',
        context: { is_restricted: false },
        assertions: { can_read: true, can_write: false },
      },
      {
        user: 'user:dana',
        object: 'bidding_agent:ba-acme-001',
        context: { is_restricted: false },
        assertions: { can_read: true, can_write: true },
      },
    ],
  },
  {
    name: '3. ReBAC - Customer self-access (portal)',
    checks: [
      {
        user: 'user:bob',
        object: 'party:globex-portal',
        context: { is_restricted: false },
        assertions: { can_read: true, can_write: true },
      },
      {
        user: 'user:bob',
        object: 'note:note-globex-001',
        context: { is_restricted: false },
        assertions: { can_read: true, can_write: true },
      },
      {
        user: 'user:bob',
        object: 'phone:phone-globex-001',
        context: { is_restricted: false },
        assertions: { can_read: true, can_write: true },
      },
      {
        user: 'user:bob',
        object: 'party:acme-corp',
        context: { is_restricted: false },
        assertions: { can_read: false, can_write: false },
      },
    ],
  },
  {
    name: '4. ABAC - Restricted parties block global grants',
    checks: [
      {
        user: 'user:alice',
        object: 'party:confidential-client',
        context: { is_restricted: true },
        assertions: { can_read: false },
      },
      {
        user: 'user:charlie',
        object: 'party:confidential-client',
        context: { is_restricted: true },
        assertions: { can_read: true, can_write: true },
      },
      {
        user: 'user:charlie',
        object: 'party_public_fields:confidential-client',
        context: { is_restricted: true },
        assertions: { can_read: true },
      },
      {
        user: 'user:charlie',
        object: 'party_standard_fields:confidential-client',
        context: { is_restricted: true },
        assertions: { can_read: true, can_write: true },
      },
      {
        user: 'user:charlie',
        object: 'party_sensitive_fields:confidential-client',
        context: { is_restricted: true },
        assertions: { can_read: true, can_write: true },
      },
      {
        user: 'user:alice',
        object: 'party_standard_fields:confidential-client',
        context: { is_restricted: true },
        assertions: { can_read: false },
      },
    ],
  },
  {
    name: '5. Field-level - Sensitivity tiers',
    checks: [
      {
        user: 'user:alice',
        object: 'party_public_fields:acme-corp',
        context: { is_restricted: false },
        assertions: { can_read: true },
      },
      {
        user: 'user:alice',
        object: 'party_standard_fields:acme-corp',
        context: { is_restricted: false },
        assertions: { can_read: true, can_write: true },
      },
      {
        user: 'user:alice',
        object: 'party_sensitive_fields:acme-corp',
        context: { is_restricted: false },
        assertions: { can_read: false },
      },
      {
        user: 'user:charlie',
        object: 'party_sensitive_fields:acme-corp',
        context: { is_restricted: false },
        assertions: { can_read: true, can_write: true },
      },
      {
        user: 'user:bob',
        object: 'party_standard_fields:globex-portal',
        context: { is_restricted: false },
        assertions: { can_read: true, can_write: true },
      },
    ],
  },
  {
    name: '6. Child objects - Type-specific grants',
    checks: [
      {
        user: 'user:eve',
        object: 'note:note-acme-001',
        context: { is_restricted: false },
        assertions: { can_read: true, can_write: true },
      },
      {
        user: 'user:eve',
        object: 'phone:phone-acme-001',
        context: { is_restricted: false },
        assertions: { can_read: true, can_write: true },
      },
      {
        user: 'user:eve',
        object: 'party:acme-corp',
        context: { is_restricted: false },
        assertions: { can_read: true, can_write: false },
      },
    ],
  },
  {
    name: '7. Message inheritance - Requests derive from models',
    checks: [
      {
        user: 'user:alice',
        object: 'get_party_request:req-002',
        context: { is_restricted: false },
        assertions: { can_read: true },
      },
      {
        user: 'user:alice',
        object: 'add_party_alias_request:req-001',
        context: { is_restricted: false },
        assertions: { can_write: true },
      },
      {
        user: 'user:charlie',
        object: 'add_party_alias_request:req-001',
        context: { is_restricted: false },
        assertions: { can_write: true },
      },
    ],
  },
  {
    name: '8. Negative tests - Permission boundaries',
    checks: [
      {
        user: 'user:bob',
        object: 'party:acme-corp',
        context: { is_restricted: false },
        assertions: { can_read: false },
      },
      {
        user: 'user:eve',
        object: 'party_standard_fields:acme-corp',
        context: { is_restricted: false },
        assertions: { can_read: false },
      },
      {
        user: 'user:dana',
        object: 'party:acme-corp',
        context: { is_restricted: false },
        assertions: { can_write: false },
      },
    ],
  },
];

export interface CheckResult {
  user: string;
  object: string;
  relation: string;
  expected: boolean;
  actual: boolean;
  passed: boolean;
  context?: Record<string, any>;
  latency?: number;
}

export interface ScenarioResult {
  name: string;
  passed: boolean;
  total: number;
  passedCount: number;
  failedCount: number;
  results: CheckResult[];
}

/**
 * Run a single check against the FGA API
 */
export async function runCheck(
  user: string,
  relation: string,
  object: string,
  context?: Record<string, any>,
  contextualTuples?: Array<{ user: string; relation: string; object: string }>
): Promise<{ allowed: boolean; latency: number }> {
  const response = await fetch('/api/fga/check', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      user,
      relation,
      object,
      context,
      contextualTuples,
    }),
  });

  if (!response.ok) {
    throw new Error(`Check failed: ${response.statusText}`);
  }

  const data = await response.json();
  return { allowed: data.allowed, latency: data.latency };
}

/**
 * Run a complete test scenario
 */
export async function runScenario(
  scenario: TestScenario,
  contextualTuples?: Array<{ user: string; relation: string; object: string }>
): Promise<ScenarioResult> {
  const results: CheckResult[] = [];
  let passedCount = 0;

  for (const check of scenario.checks) {
    for (const [relation, expectedValue] of Object.entries(check.assertions)) {
      try {
        const { allowed, latency } = await runCheck(
          check.user,
          relation,
          check.object,
          check.context,
          contextualTuples
        );

        const passed = allowed === expectedValue;
        if (passed) passedCount++;

        results.push({
          user: check.user,
          object: check.object,
          relation,
          expected: expectedValue,
          actual: allowed,
          passed,
          context: check.context,
          latency,
        });
      } catch (error) {
        results.push({
          user: check.user,
          object: check.object,
          relation,
          expected: expectedValue,
          actual: false,
          passed: false,
          context: check.context,
        });
      }
    }
  }

  return {
    name: scenario.name,
    passed: passedCount === results.length,
    total: results.length,
    passedCount,
    failedCount: results.length - passedCount,
    results,
  };
}

/**
 * Run all test scenarios
 */
export async function runAllScenarios(
  contextualTuples?: Array<{ user: string; relation: string; object: string }>
): Promise<ScenarioResult[]> {
  const results: ScenarioResult[] = [];

  for (const scenario of TEST_SCENARIOS) {
    const result = await runScenario(scenario, contextualTuples);
    results.push(result);
  }

  return results;
}
