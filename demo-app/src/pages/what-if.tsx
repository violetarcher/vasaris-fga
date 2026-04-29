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
      </div>

      {/* FGA Debug Panel */}
      <FGADebugPanel logs={fgaLogs} onClear={() => setFgaLogs([])} />
    </div>
  );
}
