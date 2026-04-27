/**
 * FGA Debug Panel Component
 * Shows live FGA API calls and responses for demonstration
 */

import React, { useState } from 'react';

export interface FGALog {
  timestamp: Date;
  type: 'check' | 'list';
  request: any;
  response: any;
  latency: number;
}

interface FGADebugPanelProps {
  logs: FGALog[];
  onClear?: () => void;
}

export default function FGADebugPanel({ logs, onClear }: FGADebugPanelProps) {
  const [expanded, setExpanded] = useState(false);

  if (logs.length === 0) {
    return null;
  }

  return (
    <div
      style={{
        position: 'fixed',
        bottom: 0,
        left: 0,
        right: 0,
        backgroundColor: '#1f2937',
        color: '#f9fafb',
        boxShadow: '0 -4px 6px rgba(0, 0, 0, 0.1)',
        zIndex: 1000,
      }}
    >
      {/* Header */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          padding: '12px 16px',
          borderBottom: expanded ? '1px solid #374151' : 'none',
          cursor: 'pointer',
        }}
        onClick={() => setExpanded(!expanded)}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <span style={{ fontSize: '18px' }}>🔍</span>
          <span style={{ fontWeight: '600' }}>FGA Debug Panel</span>
          <span
            style={{
              fontSize: '12px',
              padding: '2px 8px',
              backgroundColor: '#374151',
              borderRadius: '12px',
            }}
          >
            {logs.length} calls
          </span>
        </div>
        <div style={{ display: 'flex', gap: '8px' }}>
          {onClear && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                onClear();
              }}
              style={{
                padding: '4px 12px',
                backgroundColor: '#374151',
                border: 'none',
                borderRadius: '4px',
                color: '#f9fafb',
                cursor: 'pointer',
                fontSize: '12px',
              }}
            >
              Clear
            </button>
          )}
          <span style={{ fontSize: '20px' }}>{expanded ? '▼' : '▲'}</span>
        </div>
      </div>

      {/* Logs */}
      {expanded && (
        <div
          style={{
            maxHeight: '400px',
            overflowY: 'auto',
            padding: '16px',
          }}
        >
          {logs.map((log, index) => (
            <div
              key={index}
              style={{
                marginBottom: '12px',
                padding: '12px',
                backgroundColor: '#374151',
                borderRadius: '8px',
                fontSize: '14px',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  marginBottom: '8px',
                }}
              >
                <span style={{ fontWeight: '600', color: '#60a5fa' }}>
                  {log.type === 'check' ? 'Check' : 'List Objects'}
                </span>
                <span style={{ fontSize: '12px', color: '#9ca3af' }}>
                  {log.timestamp.toLocaleTimeString()} ({log.latency}ms)
                </span>
              </div>

              <div style={{ fontSize: '12px', color: '#d1d5db' }}>
                <div style={{ marginBottom: '4px' }}>
                  <span style={{ color: '#9ca3af' }}>User:</span>{' '}
                  {log.request.user}
                </div>
                <div style={{ marginBottom: '4px' }}>
                  <span style={{ color: '#9ca3af' }}>Relation:</span>{' '}
                  {log.request.relation}
                </div>
                <div style={{ marginBottom: '8px' }}>
                  <span style={{ color: '#9ca3af' }}>
                    {log.type === 'check' ? 'Object:' : 'Type:'}
                  </span>{' '}
                  {log.type === 'check' ? log.request.object : log.request.type}
                </div>

                <div
                  style={{
                    padding: '8px',
                    backgroundColor: '#1f2937',
                    borderRadius: '4px',
                    fontFamily: 'monospace',
                  }}
                >
                  <span style={{ color: '#9ca3af' }}>Result:</span>{' '}
                  {log.type === 'check' ? (
                    <span
                      style={{
                        color: log.response.allowed ? '#10b981' : '#ef4444',
                        fontWeight: '600',
                      }}
                    >
                      {log.response.allowed ? '✓ Allowed' : '✗ Denied'}
                    </span>
                  ) : (
                    <span style={{ color: '#60a5fa' }}>
                      {log.response.objects?.length || 0} objects
                    </span>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
