/**
 * Tuple Delete Confirmation Modal
 * Shows impact warning before deleting a tuple
 */

import React from 'react';
import type { Tuple } from '../types/fga';

interface TupleDeleteConfirmProps {
  tuple: Tuple;
  onConfirm: () => void;
  onCancel: () => void;
  loading: boolean;
}

export default function TupleDeleteConfirm({
  tuple,
  onConfirm,
  onCancel,
  loading,
}: TupleDeleteConfirmProps) {
  const getImpactWarning = (tuple: Tuple): string => {
    const { user, relation, object } = tuple;

    // User-role assignments
    if (object.startsWith('role:') && relation === 'member') {
      const role = object.split(':')[1];
      const userId = user.split(':')[1];
      return `This will remove the ${role} role from ${userId}. They will lose all permissions granted by this role.`;
    }

    // Resource type grants
    if (user.includes('#member') && object.startsWith('resource_type:')) {
      const role = user.split(':')[1].split('#')[0];
      const resourceType = object.split(':')[1];
      return `This will remove ${relation} access to all ${resourceType} objects for members of the ${role} role.`;
    }

    // Party ownership
    if (relation === 'owner' && object.startsWith('party:')) {
      return `This will remove ownership of ${object} from ${user}. They will lose direct access to this party.`;
    }

    // Resource type links
    if (relation === 'resource_type') {
      return `This will unlink ${object} from its resource type. Permission checks using resource_type grants may fail.`;
    }

    // Child object relationships
    if (relation === 'party' && user.startsWith('party:')) {
      return `This will break the parent-child relationship. Inherited permissions from the party may be lost.`;
    }

    // ABAC restrictions
    if (relation === 'is_restricted') {
      return `This will remove the restriction flag. Global role grants may now apply to this object.`;
    }

    if (relation === 'restricted_reader') {
      return `This will remove explicit restricted access. The user may lose the ability to read this confidential object.`;
    }

    return 'Deleting this tuple may affect permissions. Review carefully before proceeding.';
  };

  return (
    <div
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 2000,
      }}
      onClick={onCancel}
    >
      <div
        style={{
          backgroundColor: 'white',
          padding: '24px',
          borderRadius: '12px',
          maxWidth: '500px',
          width: '90%',
          boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ marginBottom: '20px' }}>
          <h3
            style={{
              margin: '0 0 16px 0',
              fontSize: '18px',
              fontWeight: '700',
              color: '#991b1b',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
            }}
          >
            <span style={{ fontSize: '24px' }}>⚠️</span>
            Confirm Delete
          </h3>
          <p style={{ margin: '0 0 16px 0', color: '#374151', fontSize: '14px' }}>
            Are you sure you want to delete this tuple?
          </p>
        </div>

        {/* Tuple Details */}
        <div
          style={{
            padding: '16px',
            backgroundColor: '#f9fafb',
            borderRadius: '8px',
            marginBottom: '20px',
          }}
        >
          <div style={{ marginBottom: '8px' }}>
            <span style={{ fontSize: '12px', color: '#6b7280' }}>User: </span>
            <code
              style={{
                backgroundColor: '#e5e7eb',
                padding: '2px 6px',
                borderRadius: '4px',
                fontSize: '13px',
              }}
            >
              {tuple.user}
            </code>
          </div>
          <div style={{ marginBottom: '8px' }}>
            <span style={{ fontSize: '12px', color: '#6b7280' }}>Relation: </span>
            <span
              style={{
                backgroundColor: '#dbeafe',
                color: '#1e40af',
                padding: '2px 8px',
                borderRadius: '4px',
                fontSize: '13px',
                fontWeight: '500',
              }}
            >
              {tuple.relation}
            </span>
          </div>
          <div>
            <span style={{ fontSize: '12px', color: '#6b7280' }}>Object: </span>
            <code
              style={{
                backgroundColor: '#e5e7eb',
                padding: '2px 6px',
                borderRadius: '4px',
                fontSize: '13px',
              }}
            >
              {tuple.object}
            </code>
          </div>
          {tuple.condition && (
            <div style={{ marginTop: '8px' }}>
              <span style={{ fontSize: '12px', color: '#6b7280' }}>Condition: </span>
              <span
                style={{
                  backgroundColor: '#fef3c7',
                  color: '#92400e',
                  padding: '2px 8px',
                  borderRadius: '4px',
                  fontSize: '12px',
                }}
              >
                {tuple.condition.name}
              </span>
            </div>
          )}
        </div>

        {/* Impact Warning */}
        <div
          style={{
            padding: '12px 16px',
            backgroundColor: '#fef3c7',
            borderRadius: '8px',
            marginBottom: '24px',
            border: '1px solid #fbbf24',
          }}
        >
          <div
            style={{
              fontSize: '12px',
              fontWeight: '600',
              color: '#92400e',
              marginBottom: '4px',
            }}
          >
            Impact Warning:
          </div>
          <div style={{ fontSize: '13px', color: '#78350f' }}>
            {getImpactWarning(tuple)}
          </div>
        </div>

        {/* Actions */}
        <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
          <button
            onClick={onCancel}
            disabled={loading}
            style={{
              padding: '10px 20px',
              backgroundColor: '#f3f4f6',
              border: 'none',
              borderRadius: '6px',
              color: '#374151',
              cursor: loading ? 'not-allowed' : 'pointer',
              fontWeight: '500',
              fontSize: '14px',
            }}
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            disabled={loading}
            style={{
              padding: '10px 20px',
              backgroundColor: loading ? '#9ca3af' : '#ef4444',
              border: 'none',
              borderRadius: '6px',
              color: 'white',
              cursor: loading ? 'not-allowed' : 'pointer',
              fontWeight: '500',
              fontSize: '14px',
            }}
          >
            {loading ? 'Deleting...' : 'Delete Tuple'}
          </button>
        </div>
      </div>
    </div>
  );
}
