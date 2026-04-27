/**
 * Permission Indicator Component
 * Visual indicator showing whether a field is readable/writable
 */

import React from 'react';

interface PermissionIndicatorProps {
  canRead: boolean;
  canWrite: boolean;
  fieldName: string;
}

export default function PermissionIndicator({
  canRead,
  canWrite,
  fieldName,
}: PermissionIndicatorProps) {
  const getColor = () => {
    if (canWrite) return '#10b981'; // green
    if (canRead) return '#3b82f6'; // blue
    return '#ef4444'; // red
  };

  const getLabel = () => {
    if (canWrite) return 'Read/Write';
    if (canRead) return 'Read Only';
    return 'Restricted';
  };

  const getIcon = () => {
    if (canWrite) return '✓';
    if (canRead) return '👁';
    return '🔒';
  };

  return (
    <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
      <span
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          padding: '2px 8px',
          borderRadius: '12px',
          fontSize: '12px',
          fontWeight: '500',
          backgroundColor: `${getColor()}20`,
          color: getColor(),
          border: `1px solid ${getColor()}40`,
        }}
      >
        <span style={{ marginRight: '4px' }}>{getIcon()}</span>
        {getLabel()}
      </span>
    </div>
  );
}
