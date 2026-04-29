/**
 * FGA Operation Card Component
 * Displays a single FGA operation with request/response details
 */

import React, { useState } from 'react';
import type { FGALog } from '../types/fga';

interface FGAOperationCardProps {
  log: FGALog;
  index: number;
}

export default function FGAOperationCard({ log, index }: FGAOperationCardProps) {
  const [showDetails, setShowDetails] = useState(false);

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'check':
        return '#60a5fa'; // blue
      case 'list':
        return '#a78bfa'; // purple
      case 'write':
        return '#34d399'; // green
      case 'delete':
        return '#f87171'; // red
      default:
        return '#9ca3af'; // gray
    }
  };

  const getTypeLabel = (type: string) => {
    switch (type) {
      case 'check':
        return 'CHECK';
      case 'list':
        return 'LIST';
      case 'write':
        return 'WRITE';
      case 'delete':
        return 'DELETE';
      default:
        return type.toUpperCase();
    }
  };

  const getResultDisplay = () => {
    if (log.type === 'check') {
      return (
        <span
          style={{
            color: log.response.allowed ? '#10b981' : '#ef4444',
            fontWeight: '600',
          }}
        >
          {log.response.allowed ? 'ALLOWED' : 'DENIED'}
        </span>
      );
    } else if (log.type === 'list') {
      return (
        <span style={{ color: '#60a5fa' }}>
          {log.response.objects?.length || 0} objects
        </span>
      );
    } else if (log.type === 'write') {
      return (
        <span style={{ color: log.response.success ? '#10b981' : '#ef4444' }}>
          {log.response.success ? 'SUCCESS' : 'FAILED'}
        </span>
      );
    } else if (log.type === 'delete') {
      return (
        <span style={{ color: log.response.success ? '#10b981' : '#ef4444' }}>
          {log.response.success ? 'DELETED' : 'FAILED'}
        </span>
      );
    }
    return null;
  };

  const formatJson = (obj: any) => JSON.stringify(obj, null, 2);

  const copyToClipboard = () => {
    const apiCall = {
      method: log.type === 'check' ? 'POST /api/fga/check' : `POST /api/fga/tuples/${log.type}`,
      body: log.request,
    };
    navigator.clipboard.writeText(formatJson(apiCall));
  };

  const hasContext = log.request.context && Object.keys(log.request.context).length > 0;
  const hasContextualTuples = log.request.contextualTuples && log.request.contextualTuples.length > 0;

  // For check operations, determine the result color for background tint
  const isCheck = log.type === 'check';
  const isAllowed = isCheck && log.response.allowed;
  const isDenied = isCheck && !log.response.allowed;

  // Background with subtle tint based on result
  const cardBackground = isAllowed
    ? 'linear-gradient(90deg, rgba(16, 185, 129, 0.15) 0%, #374151 15%)'
    : isDenied
      ? 'linear-gradient(90deg, rgba(239, 68, 68, 0.15) 0%, #374151 15%)'
      : '#374151';

  return (
    <div
      style={{
        marginBottom: '8px',
        padding: '12px',
        background: cardBackground,
        borderRadius: '8px',
        fontSize: '13px',
        borderLeft: `4px solid ${isCheck ? (isAllowed ? '#10b981' : '#ef4444') : getTypeColor(log.type)}`,
      }}
    >
      {/* Header Row */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '8px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          {/* Result icon for check operations */}
          {isCheck && (
            <span
              style={{
                fontSize: '16px',
                width: '24px',
                height: '24px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                borderRadius: '50%',
                backgroundColor: isAllowed ? '#10b981' : '#ef4444',
                color: '#fff',
                fontWeight: 'bold',
              }}
            >
              {isAllowed ? '✓' : '✗'}
            </span>
          )}
          <span
            style={{
              fontSize: '10px',
              fontWeight: '700',
              padding: '2px 6px',
              backgroundColor: getTypeColor(log.type),
              color: '#1f2937',
              borderRadius: '4px',
            }}
          >
            {getTypeLabel(log.type)}
          </span>
          <span style={{ fontSize: '11px', color: '#9ca3af' }}>#{index + 1}</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          {getResultDisplay()}
          <span style={{ fontSize: '11px', color: '#6b7280' }}>
            {log.latency}ms
          </span>
        </div>
      </div>

      {/* Main Content */}
      <div style={{ color: '#e5e7eb', marginBottom: '8px' }}>
        <div style={{ marginBottom: '4px' }}>
          <span style={{ color: '#9ca3af' }}>User: </span>
          <span style={{ fontFamily: 'monospace', color: '#fbbf24' }}>{log.request.user}</span>
        </div>
        <div style={{ marginBottom: '4px' }}>
          <span style={{ color: '#9ca3af' }}>Relation: </span>
          <span style={{ fontFamily: 'monospace', color: '#a78bfa' }}>{log.request.relation}</span>
        </div>
        <div>
          <span style={{ color: '#9ca3af' }}>Object: </span>
          <span style={{ fontFamily: 'monospace', color: '#34d399' }}>{log.request.object}</span>
        </div>
      </div>

      {/* Context Indicators */}
      {(hasContext || hasContextualTuples) && (
        <div style={{ display: 'flex', gap: '8px', marginBottom: '8px' }}>
          {hasContext && (
            <span
              style={{
                fontSize: '10px',
                padding: '2px 6px',
                backgroundColor: log.request.context?.is_restricted ? '#fef3c7' : '#d1fae5',
                color: log.request.context?.is_restricted ? '#92400e' : '#065f46',
                borderRadius: '4px',
              }}
            >
              is_restricted: {String(log.request.context?.is_restricted)}
            </span>
          )}
          {hasContextualTuples && (
            <span
              style={{
                fontSize: '10px',
                padding: '2px 6px',
                backgroundColor: '#e0e7ff',
                color: '#3730a3',
                borderRadius: '4px',
                border: '1px dashed #6366f1',
              }}
            >
              +{log.request.contextualTuples.length} contextual tuple(s)
            </span>
          )}
        </div>
      )}

      {/* Explanation */}
      {log.explanation && (
        <div
          style={{
            fontSize: '11px',
            color: '#9ca3af',
            fontStyle: 'italic',
            marginBottom: '8px',
            padding: '6px 8px',
            backgroundColor: '#1f2937',
            borderRadius: '4px',
          }}
        >
          {log.explanation}
        </div>
      )}

      {/* Actions */}
      <div style={{ display: 'flex', gap: '8px' }}>
        <button
          onClick={() => setShowDetails(!showDetails)}
          style={{
            fontSize: '11px',
            padding: '4px 8px',
            backgroundColor: '#4b5563',
            border: 'none',
            borderRadius: '4px',
            color: '#e5e7eb',
            cursor: 'pointer',
          }}
        >
          {showDetails ? 'Hide Details' : 'Show Details'}
        </button>
        <button
          onClick={copyToClipboard}
          style={{
            fontSize: '11px',
            padding: '4px 8px',
            backgroundColor: '#4b5563',
            border: 'none',
            borderRadius: '4px',
            color: '#e5e7eb',
            cursor: 'pointer',
          }}
        >
          Copy API Call
        </button>
      </div>

      {/* Expanded Details */}
      {showDetails && (
        <div
          style={{
            marginTop: '12px',
            padding: '8px',
            backgroundColor: '#1f2937',
            borderRadius: '4px',
            fontSize: '11px',
            fontFamily: 'monospace',
          }}
        >
          <div style={{ marginBottom: '8px' }}>
            <div style={{ color: '#9ca3af', marginBottom: '4px' }}>Request:</div>
            <pre style={{ margin: 0, color: '#e5e7eb', whiteSpace: 'pre-wrap' }}>
              {formatJson(log.request)}
            </pre>
          </div>
          <div>
            <div style={{ color: '#9ca3af', marginBottom: '4px' }}>Response:</div>
            <pre style={{ margin: 0, color: '#e5e7eb', whiteSpace: 'pre-wrap' }}>
              {formatJson(log.response)}
            </pre>
          </div>
        </div>
      )}
    </div>
  );
}
