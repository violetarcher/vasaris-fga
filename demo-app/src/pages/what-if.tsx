/**
 * What-If Scenarios Page
 * Test permission changes with contextual tuples
 */

import React, { useState } from 'react';
import { useRouter } from 'next/router';
import type { Tuple, FGALog } from '../types/fga';
import ContextualTuplePanel from '../components/ContextualTuplePanel';
import ScenarioRunner from '../components/ScenarioRunner';
import FGADebugPanel from '../components/FGADebugPanel';

export default function WhatIfPage() {
  const router = useRouter();
  const [contextualTuples, setContextualTuples] = useState<Tuple[]>([]);
  const [fgaLogs, setFgaLogs] = useState<FGALog[]>([]);

  const handleAddTuple = (tuple: Tuple) => {
    setContextualTuples((prev) => [...prev, tuple]);
    setFgaLogs((prev) => [
      ...prev,
      {
        timestamp: new Date(),
        type: 'write' as const,
        request: { operation: 'Add contextual tuple', tuple },
        response: { added: true },
        latency: 0,
        explanation: `Added contextual tuple: ${tuple.user} -> ${tuple.relation} -> ${tuple.object}`,
      },
    ]);
  };

  const handleRemoveTuple = (index: number) => {
    const removed = contextualTuples[index];
    setContextualTuples((prev) => prev.filter((_, i) => i !== index));
    setFgaLogs((prev) => [
      ...prev,
      {
        timestamp: new Date(),
        type: 'delete' as const,
        request: { operation: 'Remove contextual tuple', tuple: removed },
        response: { removed: true },
        latency: 0,
        explanation: `Removed contextual tuple: ${removed.user} -> ${removed.relation} -> ${removed.object}`,
      },
    ]);
  };

  const handleClearAll = () => {
    const count = contextualTuples.length;
    setContextualTuples([]);
    setFgaLogs((prev) => [
      ...prev,
      {
        timestamp: new Date(),
        type: 'delete' as const,
        request: { operation: 'Clear all contextual tuples' },
        response: { cleared: count },
        latency: 0,
        explanation: `Cleared ${count} contextual tuples`,
      },
    ]);
  };

  const handleLog = (log: FGALog) => {
    setFgaLogs((prev) => [...prev, log]);
  };

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#f9fafb', paddingBottom: '120px' }}>
      {/* Header */}
      <div
        style={{
          backgroundColor: '#1f2937',
          color: 'white',
          padding: '24px',
          boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
        }}
      >
        <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <h1 style={{ margin: 0, fontSize: '24px', fontWeight: '700' }}>What-If Scenarios</h1>
              <p style={{ margin: '8px 0 0 0', color: '#9ca3af' }}>
                Test permission changes with temporary contextual tuples
              </p>
            </div>
            <button
              onClick={() => router.push('/')}
              style={{
                padding: '8px 16px',
                backgroundColor: '#374151',
                border: 'none',
                borderRadius: '6px',
                color: 'white',
                cursor: 'pointer',
                fontWeight: '500',
              }}
            >
              Back to Home
            </button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '24px' }}>
        {/* Explanation */}
        <div
          style={{
            padding: '20px',
            backgroundColor: '#dbeafe',
            borderRadius: '12px',
            border: '2px solid #3b82f6',
            marginBottom: '24px',
          }}
        >
          <h3 style={{ margin: '0 0 8px 0', fontSize: '16px', fontWeight: '600', color: '#1e40af' }}>
            How Contextual Tuples Work
          </h3>
          <p style={{ margin: 0, fontSize: '14px', color: '#1e40af', lineHeight: '1.6' }}>
            Contextual tuples are <strong>temporary relationships</strong> included in a check request.
            They allow you to test "what if" scenarios without permanently modifying the FGA store.
            For example, you can test what permissions Alice would have if she were given the super_admin role,
            without actually granting that role.
          </p>
          <ul style={{ margin: '12px 0 0 0', paddingLeft: '20px', color: '#1e40af', fontSize: '13px' }}>
            <li>Contextual tuples are sent with each check request</li>
            <li>They exist only for the duration of that request</li>
            <li>They don't modify the actual FGA store</li>
            <li>Useful for previewing permission changes before committing them</li>
          </ul>
        </div>

        {/* Two Column Layout */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: '24px',
          }}
        >
          {/* Left Column - Contextual Tuples */}
          <div>
            <ContextualTuplePanel
              tuples={contextualTuples}
              onAdd={handleAddTuple}
              onRemove={handleRemoveTuple}
              onClearAll={handleClearAll}
            />
          </div>

          {/* Right Column - Scenario Runner */}
          <div>
            <ScenarioRunner
              contextualTuples={contextualTuples}
              onLog={handleLog}
            />
          </div>
        </div>

        {/* Example Scenarios */}
        <div
          style={{
            marginTop: '32px',
            padding: '24px',
            backgroundColor: 'white',
            borderRadius: '12px',
            boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
          }}
        >
          <h3 style={{ margin: '0 0 16px 0', fontSize: '18px', fontWeight: '600' }}>
            Try These Experiments
          </h3>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '16px' }}>
            <div
              style={{
                padding: '16px',
                backgroundColor: '#f0fdf4',
                borderRadius: '8px',
                border: '1px solid #86efac',
              }}
            >
              <h4 style={{ margin: '0 0 8px 0', fontSize: '14px', fontWeight: '600', color: '#065f46' }}>
                Experiment 1: Promote Alice
              </h4>
              <p style={{ margin: 0, fontSize: '13px', color: '#047857' }}>
                Add <code>user:alice {'->'} member {'->'} role:super_admin</code> and run Scenario 4 (Field-level).
                Alice should now be able to read sensitive fields.
              </p>
            </div>

            <div
              style={{
                padding: '16px',
                backgroundColor: '#fef3c7',
                borderRadius: '8px',
                border: '1px solid #fcd34d',
              }}
            >
              <h4 style={{ margin: '0 0 8px 0', fontSize: '14px', fontWeight: '600', color: '#92400e' }}>
                Experiment 2: Grant Bob Employee Role
              </h4>
              <p style={{ margin: 0, fontSize: '13px', color: '#b45309' }}>
                Add <code>user:bob {'->'} member {'->'} role:business_getter</code> and run Scenario 7 (Negative tests).
                Watch how Bob's permissions change for party:acme-corp.
              </p>
            </div>

            <div
              style={{
                padding: '16px',
                backgroundColor: '#e0e7ff',
                borderRadius: '8px',
                border: '1px solid #a5b4fc',
              }}
            >
              <h4 style={{ margin: '0 0 8px 0', fontSize: '14px', fontWeight: '600', color: '#3730a3' }}>
                Experiment 3: Grant Restricted Access
              </h4>
              <p style={{ margin: 0, fontSize: '13px', color: '#4338ca' }}>
                Add <code>user:alice {'->'} restricted_reader {'->'} party:confidential-client</code> and run Scenario 3 (ABAC).
                Alice should now be able to read the confidential party.
              </p>
            </div>

            <div
              style={{
                padding: '16px',
                backgroundColor: '#fce7f3',
                borderRadius: '8px',
                border: '1px solid #f9a8d4',
              }}
            >
              <h4 style={{ margin: '0 0 8px 0', fontSize: '14px', fontWeight: '600', color: '#9d174d' }}>
                Experiment 4: Multi-Role Stacking
              </h4>
              <p style={{ margin: 0, fontSize: '13px', color: '#be185d' }}>
                Add both <code>user:eve {'->'} member {'->'} role:bids</code> and
                <code>role:marketplace</code>. Run Scenario 5 to see additive permissions.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* FGA Debug Panel */}
      <FGADebugPanel logs={fgaLogs} onClear={() => setFgaLogs([])} />
    </div>
  );
}
