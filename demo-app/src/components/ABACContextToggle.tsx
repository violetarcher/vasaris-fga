/**
 * ABAC Context Toggle Component
 * Allows manual control of the is_restricted context parameter
 */

import React from 'react';

interface ABACContextToggleProps {
  isRestricted: boolean;
  onChange: (value: boolean) => void;
  disabled?: boolean;
}

export default function ABACContextToggle({
  isRestricted,
  onChange,
  disabled = false,
}: ABACContextToggleProps) {
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: '12px',
        padding: '12px 16px',
        backgroundColor: isRestricted ? '#fef3c7' : '#d1fae5',
        borderRadius: '8px',
        border: `2px solid ${isRestricted ? '#f59e0b' : '#10b981'}`,
        transition: 'all 0.2s',
      }}
    >
      {/* Toggle Switch */}
      <label
        style={{
          position: 'relative',
          display: 'inline-block',
          width: '48px',
          height: '26px',
          cursor: disabled ? 'not-allowed' : 'pointer',
          opacity: disabled ? 0.5 : 1,
        }}
      >
        <input
          type="checkbox"
          checked={isRestricted}
          onChange={(e) => !disabled && onChange(e.target.checked)}
          disabled={disabled}
          style={{
            opacity: 0,
            width: 0,
            height: 0,
          }}
        />
        <span
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: isRestricted ? '#f59e0b' : '#10b981',
            borderRadius: '26px',
            transition: 'background-color 0.2s',
          }}
        />
        <span
          style={{
            position: 'absolute',
            content: '""',
            height: '20px',
            width: '20px',
            left: isRestricted ? '24px' : '3px',
            bottom: '3px',
            backgroundColor: 'white',
            borderRadius: '50%',
            transition: 'left 0.2s',
            boxShadow: '0 2px 4px rgba(0,0,0,0.2)',
          }}
        />
      </label>

      {/* Label and Explanation */}
      <div style={{ flex: 1 }}>
        <div
          style={{
            fontWeight: '600',
            fontSize: '14px',
            color: isRestricted ? '#92400e' : '#065f46',
            marginBottom: '2px',
          }}
        >
          ABAC Context: is_restricted = {String(isRestricted)}
        </div>
        <div
          style={{
            fontSize: '12px',
            color: isRestricted ? '#b45309' : '#047857',
          }}
        >
          {isRestricted ? (
            <>
              <strong>Restricted Mode:</strong> Global role grants are blocked by{' '}
              <code style={{ backgroundColor: 'rgba(0,0,0,0.1)', padding: '1px 4px', borderRadius: '3px' }}>
                is_not_restricted
              </code>{' '}
              condition. Only explicit grants (like restricted_reader) allow access.
            </>
          ) : (
            <>
              <strong>Normal Mode:</strong> Global role grants apply normally. Users with appropriate roles
              can access resources through{' '}
              <code style={{ backgroundColor: 'rgba(0,0,0,0.1)', padding: '1px 4px', borderRadius: '3px' }}>
                resource_type
              </code>{' '}
              permissions.
            </>
          )}
        </div>
      </div>

      {/* Visual Indicator */}
      <div
        style={{
          width: '40px',
          height: '40px',
          borderRadius: '50%',
          backgroundColor: isRestricted ? '#fbbf24' : '#34d399',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: '20px',
          boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
        }}
      >
        {isRestricted ? '🔒' : '🔓'}
      </div>
    </div>
  );
}
