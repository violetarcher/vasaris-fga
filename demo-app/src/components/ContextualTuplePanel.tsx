/**
 * Contextual Tuple Panel Component
 * Allows adding temporary tuples for what-if scenarios
 */

import React, { useState } from 'react';
import type { Tuple } from '../types/fga';

interface ContextualTuplePanelProps {
  tuples: Tuple[];
  onAdd: (tuple: Tuple) => void;
  onRemove: (index: number) => void;
  onClearAll: () => void;
}

const QUICK_ADD_OPTIONS = [
  { label: 'Grant Alice Super Admin', user: 'user:alice', relation: 'member', object: 'role:super_admin' },
  { label: 'Grant Bob Business Getter', user: 'user:bob', relation: 'member', object: 'role:business_getter' },
  { label: 'Grant Dana Client Services', user: 'user:dana', relation: 'member', object: 'role:client_services' },
  { label: 'Grant Eve Bids Role', user: 'user:eve', relation: 'member', object: 'role:bids' },
  { label: 'Make Alice Party Owner', user: 'user:alice', relation: 'owner', object: 'party:acme-corp' },
  { label: 'Grant Charlie Restricted Reader on Confidential', user: 'user:alice', relation: 'restricted_reader', object: 'party:confidential-client' },
];

export default function ContextualTuplePanel({
  tuples,
  onAdd,
  onRemove,
  onClearAll,
}: ContextualTuplePanelProps) {
  const [showForm, setShowForm] = useState(false);
  const [userValue, setUserValue] = useState('user:');
  const [relationValue, setRelationValue] = useState('member');
  const [objectValue, setObjectValue] = useState('role:');

  const handleAdd = () => {
    if (!userValue.includes(':') || !objectValue.includes(':')) return;

    onAdd({
      user: userValue,
      relation: relationValue,
      object: objectValue,
    });

    // Reset form
    setUserValue('user:');
    setObjectValue('role:');
    setShowForm(false);
  };

  const handleQuickAdd = (option: typeof QUICK_ADD_OPTIONS[0]) => {
    // Check if already added
    const exists = tuples.some(
      (t) => t.user === option.user && t.relation === option.relation && t.object === option.object
    );
    if (exists) return;

    onAdd({
      user: option.user,
      relation: option.relation,
      object: option.object,
    });
  };

  return (
    <div
      style={{
        backgroundColor: 'white',
        borderRadius: '12px',
        boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
        border: '2px dashed #6366f1',
        overflow: 'hidden',
      }}
    >
      {/* Header */}
      <div
        style={{
          padding: '16px 20px',
          backgroundColor: '#eef2ff',
          borderBottom: '1px solid #e0e7ff',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}
      >
        <div>
          <h3 style={{ margin: 0, fontSize: '16px', fontWeight: '600', color: '#4338ca' }}>
            Contextual Tuples (What-If)
          </h3>
          <p style={{ margin: '4px 0 0 0', fontSize: '12px', color: '#6366f1' }}>
            Add temporary tuples to test permission changes without modifying the store
          </p>
        </div>
        {tuples.length > 0 && (
          <button
            onClick={onClearAll}
            style={{
              padding: '6px 12px',
              backgroundColor: '#fee2e2',
              border: 'none',
              borderRadius: '6px',
              color: '#991b1b',
              cursor: 'pointer',
              fontSize: '12px',
              fontWeight: '500',
            }}
          >
            Clear All ({tuples.length})
          </button>
        )}
      </div>

      {/* Current Contextual Tuples */}
      {tuples.length > 0 && (
        <div style={{ padding: '16px 20px', borderBottom: '1px solid #e5e7eb' }}>
          <div style={{ fontSize: '12px', color: '#6b7280', marginBottom: '8px' }}>
            Active Contextual Tuples:
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {tuples.map((tuple, index) => (
              <div
                key={index}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  padding: '8px 12px',
                  backgroundColor: '#f0fdf4',
                  borderRadius: '6px',
                  border: '1px dashed #86efac',
                }}
              >
                <div style={{ flex: 1, fontSize: '13px' }}>
                  <code style={{ color: '#047857' }}>{tuple.user}</code>
                  <span style={{ color: '#6b7280', margin: '0 6px' }}></span>
                  <span
                    style={{
                      backgroundColor: '#a7f3d0',
                      color: '#065f46',
                      padding: '1px 6px',
                      borderRadius: '4px',
                      fontSize: '11px',
                      fontWeight: '500',
                    }}
                  >
                    {tuple.relation}
                  </span>
                  <span style={{ color: '#6b7280', margin: '0 6px' }}></span>
                  <code style={{ color: '#047857' }}>{tuple.object}</code>
                </div>
                <button
                  onClick={() => onRemove(index)}
                  style={{
                    padding: '4px 8px',
                    backgroundColor: '#fecaca',
                    border: 'none',
                    borderRadius: '4px',
                    color: '#991b1b',
                    cursor: 'pointer',
                    fontSize: '10px',
                  }}
                >
                  Remove
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Quick Add Buttons */}
      <div style={{ padding: '16px 20px', borderBottom: '1px solid #e5e7eb' }}>
        <div style={{ fontSize: '12px', color: '#6b7280', marginBottom: '8px' }}>
          Quick Add:
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
          {QUICK_ADD_OPTIONS.map((option, index) => {
            const isAdded = tuples.some(
              (t) =>
                t.user === option.user &&
                t.relation === option.relation &&
                t.object === option.object
            );
            return (
              <button
                key={index}
                onClick={() => handleQuickAdd(option)}
                disabled={isAdded}
                style={{
                  padding: '6px 12px',
                  backgroundColor: isAdded ? '#d1d5db' : '#e0e7ff',
                  border: 'none',
                  borderRadius: '6px',
                  color: isAdded ? '#6b7280' : '#4338ca',
                  cursor: isAdded ? 'not-allowed' : 'pointer',
                  fontSize: '12px',
                  fontWeight: '500',
                }}
              >
                {isAdded ? '+ ' : '+ '}{option.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Custom Add Form */}
      <div style={{ padding: '16px 20px' }}>
        {!showForm ? (
          <button
            onClick={() => setShowForm(true)}
            style={{
              padding: '10px 20px',
              backgroundColor: '#6366f1',
              border: 'none',
              borderRadius: '6px',
              color: 'white',
              cursor: 'pointer',
              fontWeight: '500',
              fontSize: '14px',
            }}
          >
            + Add Custom Tuple
          </button>
        ) : (
          <div
            style={{
              padding: '16px',
              backgroundColor: '#f9fafb',
              borderRadius: '8px',
            }}
          >
            <div style={{ display: 'flex', gap: '12px', marginBottom: '12px', flexWrap: 'wrap' }}>
              <div style={{ flex: 1, minWidth: '150px' }}>
                <label style={{ display: 'block', fontSize: '12px', color: '#6b7280', marginBottom: '4px' }}>
                  User
                </label>
                <input
                  type="text"
                  value={userValue}
                  onChange={(e) => setUserValue(e.target.value)}
                  placeholder="user:alice"
                  style={{
                    width: '100%',
                    padding: '8px 12px',
                    borderRadius: '6px',
                    border: '1px solid #d1d5db',
                    fontSize: '13px',
                  }}
                />
              </div>
              <div style={{ minWidth: '120px' }}>
                <label style={{ display: 'block', fontSize: '12px', color: '#6b7280', marginBottom: '4px' }}>
                  Relation
                </label>
                <select
                  value={relationValue}
                  onChange={(e) => setRelationValue(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '8px 12px',
                    borderRadius: '6px',
                    border: '1px solid #d1d5db',
                    fontSize: '13px',
                  }}
                >
                  <option value="member">member</option>
                  <option value="owner">owner</option>
                  <option value="reader">reader</option>
                  <option value="writer">writer</option>
                  <option value="restricted_reader">restricted_reader</option>
                  <option value="party">party</option>
                  <option value="user">user</option>
                </select>
              </div>
              <div style={{ flex: 1, minWidth: '150px' }}>
                <label style={{ display: 'block', fontSize: '12px', color: '#6b7280', marginBottom: '4px' }}>
                  Object
                </label>
                <input
                  type="text"
                  value={objectValue}
                  onChange={(e) => setObjectValue(e.target.value)}
                  placeholder="role:super_admin"
                  style={{
                    width: '100%',
                    padding: '8px 12px',
                    borderRadius: '6px',
                    border: '1px solid #d1d5db',
                    fontSize: '13px',
                  }}
                />
              </div>
            </div>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button
                onClick={handleAdd}
                style={{
                  padding: '8px 16px',
                  backgroundColor: '#10b981',
                  border: 'none',
                  borderRadius: '6px',
                  color: 'white',
                  cursor: 'pointer',
                  fontWeight: '500',
                  fontSize: '13px',
                }}
              >
                Add Tuple
              </button>
              <button
                onClick={() => setShowForm(false)}
                style={{
                  padding: '8px 16px',
                  backgroundColor: '#e5e7eb',
                  border: 'none',
                  borderRadius: '6px',
                  color: '#374151',
                  cursor: 'pointer',
                  fontWeight: '500',
                  fontSize: '13px',
                }}
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
