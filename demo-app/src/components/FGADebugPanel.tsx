/**
 * FGA Debug Panel Component
 * Shows live FGA API calls and responses for demonstration
 * Enhanced with context display and operation cards
 */

import React, { useState } from 'react';
import type { FGALog } from '../types/fga';
import FGAOperationCard from './FGAOperationCard';

// Re-export FGALog type for backward compatibility
export type { FGALog } from '../types/fga';

interface FGADebugPanelProps {
  logs: FGALog[];
  onClear?: () => void;
  context?: { is_restricted: boolean };
}

export default function FGADebugPanel({ logs, onClear, context }: FGADebugPanelProps) {
  const [expanded, setExpanded] = useState(false);
  const [filterType, setFilterType] = useState<string | null>(null);
  const [compactView, setCompactView] = useState(false);

  if (logs.length === 0) {
    return null;
  }

  const filteredLogs = filterType
    ? logs.filter((log) => log.type === filterType)
    : logs;

  const checkCount = logs.filter((l) => l.type === 'check').length;
  const allowedCount = logs.filter((l) => l.type === 'check' && l.response.allowed).length;
  const deniedCount = checkCount - allowedCount;
  const writeCount = logs.filter((l) => l.type === 'write').length;
  const deleteCount = logs.filter((l) => l.type === 'delete').length;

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

          {/* Stats badges */}
          <div style={{ display: 'flex', gap: '6px' }}>
            <span
              style={{
                fontSize: '11px',
                padding: '2px 8px',
                backgroundColor: '#374151',
                borderRadius: '12px',
              }}
            >
              {logs.length} calls
            </span>
            {checkCount > 0 && (
              <>
                <span
                  style={{
                    fontSize: '11px',
                    padding: '2px 8px',
                    backgroundColor: '#065f46',
                    borderRadius: '12px',
                  }}
                >
                  {allowedCount} allowed
                </span>
                <span
                  style={{
                    fontSize: '11px',
                    padding: '2px 8px',
                    backgroundColor: '#991b1b',
                    borderRadius: '12px',
                  }}
                >
                  {deniedCount} denied
                </span>
              </>
            )}
            {writeCount > 0 && (
              <span
                style={{
                  fontSize: '11px',
                  padding: '2px 8px',
                  backgroundColor: '#1e40af',
                  borderRadius: '12px',
                }}
              >
                {writeCount} writes
              </span>
            )}
            {deleteCount > 0 && (
              <span
                style={{
                  fontSize: '11px',
                  padding: '2px 8px',
                  backgroundColor: '#9f1239',
                  borderRadius: '12px',
                }}
              >
                {deleteCount} deletes
              </span>
            )}
          </div>

          {/* Context indicator */}
          {context !== undefined && (
            <span
              style={{
                fontSize: '11px',
                padding: '4px 8px',
                backgroundColor: context.is_restricted ? '#fef3c7' : '#d1fae5',
                color: context.is_restricted ? '#92400e' : '#065f46',
                borderRadius: '4px',
                fontWeight: '500',
              }}
            >
              ABAC: is_restricted={String(context.is_restricted)}
            </span>
          )}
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

      {/* Expanded Content */}
      {expanded && (
        <div>
          {/* Filter Bar */}
          <div
            style={{
              padding: '8px 16px',
              borderBottom: '1px solid #374151',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
              <span style={{ fontSize: '12px', color: '#9ca3af', marginRight: '8px' }}>
                Filter:
              </span>
              {[
                { value: null, label: 'All' },
                { value: 'check', label: 'Checks' },
                { value: 'write', label: 'Writes' },
                { value: 'delete', label: 'Deletes' },
              ].map((opt) => (
                <button
                  key={opt.value || 'all'}
                  onClick={() => setFilterType(opt.value)}
                  style={{
                    padding: '2px 10px',
                    backgroundColor: filterType === opt.value ? '#3b82f6' : '#4b5563',
                    border: 'none',
                    borderRadius: '4px',
                    color: '#f9fafb',
                    cursor: 'pointer',
                    fontSize: '11px',
                  }}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
              <span style={{ fontSize: '12px', color: '#9ca3af' }}>View:</span>
              <button
                onClick={() => setCompactView(true)}
                style={{
                  padding: '2px 10px',
                  backgroundColor: compactView ? '#3b82f6' : '#4b5563',
                  border: 'none',
                  borderRadius: '4px',
                  color: '#f9fafb',
                  cursor: 'pointer',
                  fontSize: '11px',
                }}
              >
                Compact
              </button>
              <button
                onClick={() => setCompactView(false)}
                style={{
                  padding: '2px 10px',
                  backgroundColor: !compactView ? '#3b82f6' : '#4b5563',
                  border: 'none',
                  borderRadius: '4px',
                  color: '#f9fafb',
                  cursor: 'pointer',
                  fontSize: '11px',
                }}
              >
                Detailed
              </button>
            </div>
          </div>

          {/* Logs */}
          <div
            style={{
              maxHeight: '400px',
              overflowY: 'auto',
              padding: '12px 16px',
            }}
          >
            {filteredLogs.length === 0 ? (
              <div style={{ textAlign: 'center', color: '#6b7280', padding: '24px' }}>
                No operations match the current filter
              </div>
            ) : compactView ? (
              /* Compact View - Grid of results */
              <div>
                {/* Table Header */}
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '32px 70px 100px 90px 1fr 80px 50px',
                    gap: '8px',
                    padding: '8px 12px',
                    backgroundColor: '#1f2937',
                    borderRadius: '4px',
                    marginBottom: '4px',
                    fontSize: '11px',
                    fontWeight: '600',
                    color: '#9ca3af',
                  }}
                >
                  <span></span>
                  <span>Type</span>
                  <span>User</span>
                  <span>Relation</span>
                  <span>Object</span>
                  <span>Result</span>
                  <span>Time</span>
                </div>
                {/* Rows */}
                {filteredLogs.map((log, index) => {
                  const isCheck = log.type === 'check';
                  const isAllowed = isCheck && log.response.allowed;
                  const isDenied = isCheck && !log.response.allowed;
                  const rowBg = isAllowed
                    ? 'rgba(16, 185, 129, 0.1)'
                    : isDenied
                      ? 'rgba(239, 68, 68, 0.1)'
                      : 'transparent';

                  return (
                    <div
                      key={index}
                      style={{
                        display: 'grid',
                        gridTemplateColumns: '32px 70px 100px 90px 1fr 80px 50px',
                        gap: '8px',
                        padding: '6px 12px',
                        backgroundColor: rowBg,
                        borderRadius: '4px',
                        marginBottom: '2px',
                        fontSize: '12px',
                        alignItems: 'center',
                        borderLeft: `3px solid ${isCheck ? (isAllowed ? '#10b981' : '#ef4444') : '#60a5fa'}`,
                      }}
                    >
                      {/* Result Icon */}
                      <span>
                        {isCheck && (
                          <span
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              width: '20px',
                              height: '20px',
                              borderRadius: '50%',
                              backgroundColor: isAllowed ? '#10b981' : '#ef4444',
                              color: '#fff',
                              fontSize: '12px',
                              fontWeight: 'bold',
                            }}
                          >
                            {isAllowed ? '✓' : '✗'}
                          </span>
                        )}
                      </span>
                      {/* Type */}
                      <span
                        style={{
                          fontSize: '10px',
                          fontWeight: '600',
                          padding: '2px 6px',
                          backgroundColor: log.type === 'check' ? '#60a5fa' : log.type === 'write' ? '#34d399' : '#f87171',
                          color: '#1f2937',
                          borderRadius: '4px',
                          textAlign: 'center',
                        }}
                      >
                        {log.type.toUpperCase()}
                      </span>
                      {/* User */}
                      <span style={{ fontFamily: 'monospace', color: '#fbbf24', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {log.request.user?.replace('user:', '')}
                      </span>
                      {/* Relation */}
                      <span style={{ fontFamily: 'monospace', color: '#a78bfa', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {log.request.relation || '-'}
                      </span>
                      {/* Object */}
                      <span style={{ fontFamily: 'monospace', color: '#34d399', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {log.request.object}
                      </span>
                      {/* Result */}
                      <span style={{ fontWeight: '600', color: isAllowed ? '#10b981' : isDenied ? '#ef4444' : '#9ca3af' }}>
                        {isCheck
                          ? (isAllowed ? 'ALLOWED' : 'DENIED')
                          : log.response.success
                            ? 'SUCCESS'
                            : 'FAILED'}
                      </span>
                      {/* Time */}
                      <span style={{ color: '#6b7280', fontSize: '11px' }}>
                        {log.latency}ms
                      </span>
                    </div>
                  );
                })}
              </div>
            ) : (
              /* Detailed View - Full Cards */
              filteredLogs.map((log, index) => (
                <FGAOperationCard
                  key={index}
                  log={log}
                  index={logs.indexOf(log)}
                />
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
