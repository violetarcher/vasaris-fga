/**
 * Scenario Runner Component
 * Runs test scenarios and displays results
 */

import React, { useState } from 'react';
import { TEST_SCENARIOS, runScenario, runAllScenarios, ScenarioResult } from '../lib/scenario-runner';
import type { Tuple } from '../types/fga';

interface ScenarioRunnerProps {
  contextualTuples: Tuple[];
  onLog: (log: any) => void;
}

export default function ScenarioRunner({ contextualTuples, onLog }: ScenarioRunnerProps) {
  const [results, setResults] = useState<ScenarioResult[]>([]);
  const [running, setRunning] = useState(false);
  const [runningScenario, setRunningScenario] = useState<string | null>(null);
  const [expandedScenario, setExpandedScenario] = useState<string | null>(null);

  const handleRunAll = async () => {
    setRunning(true);
    setResults([]);

    try {
      const allResults = await runAllScenarios(contextualTuples);
      setResults(allResults);

      // Log summary
      const passed = allResults.filter((r) => r.passed).length;
      const total = allResults.length;
      onLog({
        timestamp: new Date(),
        type: 'check',
        request: { operation: 'Run all scenarios', contextualTuples: contextualTuples.length },
        response: { passed, total, allPassed: passed === total },
        latency: 0,
        explanation: `Ran ${total} scenarios: ${passed} passed, ${total - passed} failed`,
      });
    } catch (error) {
      console.error('Error running scenarios:', error);
    } finally {
      setRunning(false);
    }
  };

  const handleRunSingle = async (scenario: typeof TEST_SCENARIOS[0]) => {
    setRunningScenario(scenario.name);

    try {
      const result = await runScenario(scenario, contextualTuples);
      setResults((prev) => {
        const existing = prev.findIndex((r) => r.name === scenario.name);
        if (existing >= 0) {
          const newResults = [...prev];
          newResults[existing] = result;
          return newResults;
        }
        return [...prev, result];
      });

      onLog({
        timestamp: new Date(),
        type: 'check',
        request: { operation: `Run: ${scenario.name}`, contextualTuples: contextualTuples.length },
        response: { passed: result.passed, passedCount: result.passedCount, total: result.total },
        latency: 0,
        explanation: `${result.name}: ${result.passedCount}/${result.total} checks passed`,
      });
    } catch (error) {
      console.error('Error running scenario:', error);
    } finally {
      setRunningScenario(null);
    }
  };

  const getScenarioResult = (name: string) => results.find((r) => r.name === name);

  const totalPassed = results.filter((r) => r.passed).length;
  const totalRun = results.length;

  return (
    <div
      style={{
        backgroundColor: 'white',
        borderRadius: '12px',
        boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
        overflow: 'hidden',
      }}
    >
      {/* Header */}
      <div
        style={{
          padding: '16px 20px',
          backgroundColor: '#f9fafb',
          borderBottom: '1px solid #e5e7eb',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}
      >
        <div>
          <h3 style={{ margin: 0, fontSize: '16px', fontWeight: '600', color: '#1f2937' }}>
            Test Scenarios
          </h3>
          <p style={{ margin: '4px 0 0 0', fontSize: '12px', color: '#6b7280' }}>
            {TEST_SCENARIOS.length} scenarios from store.fga.yaml
            {contextualTuples.length > 0 && (
              <span style={{ color: '#6366f1' }}> (+{contextualTuples.length} contextual tuples)</span>
            )}
          </p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          {totalRun > 0 && (
            <div
              style={{
                padding: '6px 12px',
                backgroundColor: totalPassed === totalRun ? '#d1fae5' : '#fee2e2',
                borderRadius: '6px',
                fontSize: '13px',
                fontWeight: '500',
                color: totalPassed === totalRun ? '#065f46' : '#991b1b',
              }}
            >
              {totalPassed}/{totalRun} Passed
            </div>
          )}
          <button
            onClick={handleRunAll}
            disabled={running}
            style={{
              padding: '8px 16px',
              backgroundColor: running ? '#9ca3af' : '#3b82f6',
              border: 'none',
              borderRadius: '6px',
              color: 'white',
              cursor: running ? 'not-allowed' : 'pointer',
              fontWeight: '500',
              fontSize: '13px',
            }}
          >
            {running ? 'Running...' : 'Run All'}
          </button>
        </div>
      </div>

      {/* Scenario List */}
      <div style={{ padding: '16px 20px' }}>
        {TEST_SCENARIOS.map((scenario) => {
          const result = getScenarioResult(scenario.name);
          const isExpanded = expandedScenario === scenario.name;
          const isRunning = runningScenario === scenario.name;

          return (
            <div
              key={scenario.name}
              style={{
                marginBottom: '12px',
                backgroundColor: '#f9fafb',
                borderRadius: '8px',
                border: result
                  ? `2px solid ${result.passed ? '#86efac' : '#fca5a5'}`
                  : '2px solid #e5e7eb',
                overflow: 'hidden',
              }}
            >
              {/* Scenario Header */}
              <div
                style={{
                  padding: '12px 16px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  cursor: result ? 'pointer' : 'default',
                }}
                onClick={() => result && setExpandedScenario(isExpanded ? null : scenario.name)}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  {/* Status Indicator */}
                  {result ? (
                    <div
                      style={{
                        width: '24px',
                        height: '24px',
                        borderRadius: '50%',
                        backgroundColor: result.passed ? '#10b981' : '#ef4444',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: 'white',
                        fontSize: '14px',
                      }}
                    >
                      {result.passed ? '✓' : '✗'}
                    </div>
                  ) : (
                    <div
                      style={{
                        width: '24px',
                        height: '24px',
                        borderRadius: '50%',
                        backgroundColor: '#e5e7eb',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: '#9ca3af',
                        fontSize: '12px',
                      }}
                    >
                      ?
                    </div>
                  )}

                  <div>
                    <div style={{ fontWeight: '600', fontSize: '14px', color: '#1f2937' }}>
                      {scenario.name}
                    </div>
                    <div style={{ fontSize: '12px', color: '#6b7280' }}>
                      {scenario.checks.length} checks
                      {result && (
                        <span
                          style={{
                            marginLeft: '8px',
                            color: result.passed ? '#065f46' : '#991b1b',
                          }}
                        >
                          ({result.passedCount}/{result.total} passed)
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleRunSingle(scenario);
                    }}
                    disabled={isRunning}
                    style={{
                      padding: '6px 12px',
                      backgroundColor: isRunning ? '#9ca3af' : '#e5e7eb',
                      border: 'none',
                      borderRadius: '6px',
                      color: '#374151',
                      cursor: isRunning ? 'not-allowed' : 'pointer',
                      fontSize: '12px',
                      fontWeight: '500',
                    }}
                  >
                    {isRunning ? 'Running...' : 'Run'}
                  </button>
                  {result && (
                    <span style={{ fontSize: '16px', color: '#9ca3af' }}>
                      {isExpanded ? '▼' : '▶'}
                    </span>
                  )}
                </div>
              </div>

              {/* Expanded Results */}
              {isExpanded && result && (
                <div
                  style={{
                    padding: '0 16px 16px 16px',
                    borderTop: '1px solid #e5e7eb',
                  }}
                >
                  <table
                    style={{
                      width: '100%',
                      borderCollapse: 'collapse',
                      marginTop: '12px',
                      fontSize: '12px',
                    }}
                  >
                    <thead>
                      <tr style={{ backgroundColor: '#e5e7eb' }}>
                        <th style={{ padding: '8px', textAlign: 'left' }}>Status</th>
                        <th style={{ padding: '8px', textAlign: 'left' }}>User</th>
                        <th style={{ padding: '8px', textAlign: 'left' }}>Relation</th>
                        <th style={{ padding: '8px', textAlign: 'left' }}>Object</th>
                        <th style={{ padding: '8px', textAlign: 'left' }}>Expected</th>
                        <th style={{ padding: '8px', textAlign: 'left' }}>Actual</th>
                      </tr>
                    </thead>
                    <tbody>
                      {result.results.map((check, idx) => (
                        <tr
                          key={idx}
                          style={{
                            backgroundColor: check.passed ? '#f0fdf4' : '#fef2f2',
                            borderBottom: '1px solid #e5e7eb',
                          }}
                        >
                          <td style={{ padding: '8px' }}>
                            <span
                              style={{
                                display: 'inline-block',
                                width: '18px',
                                height: '18px',
                                borderRadius: '50%',
                                backgroundColor: check.passed ? '#10b981' : '#ef4444',
                                color: 'white',
                                textAlign: 'center',
                                lineHeight: '18px',
                                fontSize: '10px',
                              }}
                            >
                              {check.passed ? '✓' : '✗'}
                            </span>
                          </td>
                          <td style={{ padding: '8px' }}>
                            <code style={{ fontSize: '11px' }}>{check.user}</code>
                          </td>
                          <td style={{ padding: '8px' }}>
                            <span
                              style={{
                                backgroundColor: '#dbeafe',
                                color: '#1e40af',
                                padding: '2px 6px',
                                borderRadius: '4px',
                                fontSize: '10px',
                              }}
                            >
                              {check.relation}
                            </span>
                          </td>
                          <td style={{ padding: '8px' }}>
                            <code style={{ fontSize: '11px' }}>{check.object}</code>
                          </td>
                          <td style={{ padding: '8px' }}>
                            <span
                              style={{
                                color: check.expected ? '#065f46' : '#991b1b',
                                fontWeight: '600',
                              }}
                            >
                              {String(check.expected)}
                            </span>
                          </td>
                          <td style={{ padding: '8px' }}>
                            <span
                              style={{
                                color: check.actual ? '#065f46' : '#991b1b',
                                fontWeight: '600',
                              }}
                            >
                              {String(check.actual)}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
