/**
 * Tuple Form Component
 * Form for creating new tuples with validation
 */

import React, { useState } from 'react';
import type { Tuple } from '../types/fga';

interface TupleFormProps {
  onSubmit: (tuple: Tuple) => Promise<void>;
  loading: boolean;
}

const USER_TYPES = ['user', 'role', 'customer', 'party', 'resource_type', 'employee'];
const OBJECT_TYPES = [
  'role',
  'party',
  'note',
  'phone',
  'bidding_agent',
  'party_alias',
  'resource_type',
  'party_public_fields',
  'party_standard_fields',
  'party_sensitive_fields',
  'employee',
  'customer',
  'get_party_request',
  'add_party_alias_request',
];
const RELATIONS = [
  'member',
  'user',
  'owner',
  'reader',
  'writer',
  'party',
  'parent',
  'resource_type',
  'is_restricted',
  'restricted_reader',
  'derives_from',
  'party_alias',
  'can_read',
  'can_write',
];
const CONDITIONS = ['is_not_restricted'];

export default function TupleForm({ onSubmit, loading }: TupleFormProps) {
  const [userType, setUserType] = useState('user');
  const [userId, setUserId] = useState('');
  const [userRelationSuffix, setUserRelationSuffix] = useState('');
  const [relation, setRelation] = useState('member');
  const [objectType, setObjectType] = useState('role');
  const [objectId, setObjectId] = useState('');
  const [useCondition, setUseCondition] = useState(false);
  const [conditionName, setConditionName] = useState('is_not_restricted');
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const buildUser = () => {
    let user = `${userType}:${userId}`;
    if (userRelationSuffix) {
      user += `#${userRelationSuffix}`;
    }
    return user;
  };

  const buildObject = () => `${objectType}:${objectId}`;

  const validate = (): string | null => {
    if (!userId.trim()) return 'User ID is required';
    if (!objectId.trim()) return 'Object ID is required';
    if (!/^[a-zA-Z0-9_-]+$/.test(userId)) return 'User ID can only contain letters, numbers, hyphens, and underscores';
    if (!/^[a-zA-Z0-9_-]+$/.test(objectId)) return 'Object ID can only contain letters, numbers, hyphens, and underscores';
    if (userRelationSuffix && !/^[a-zA-Z_]+$/.test(userRelationSuffix)) return 'Relation suffix can only contain letters and underscores';
    return null;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(false);

    const validationError = validate();
    if (validationError) {
      setError(validationError);
      return;
    }

    const tuple: Tuple = {
      user: buildUser(),
      relation,
      object: buildObject(),
    };

    if (useCondition && conditionName) {
      tuple.condition = { name: conditionName };
    }

    try {
      await onSubmit(tuple);
      setSuccess(true);
      // Reset form
      setUserId('');
      setObjectId('');
      setUserRelationSuffix('');
      setUseCondition(false);
      setTimeout(() => setSuccess(false), 3000);
    } catch (err: any) {
      setError(err.message || 'Failed to create tuple');
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <div
        style={{
          backgroundColor: 'white',
          padding: '24px',
          borderRadius: '12px',
          boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
        }}
      >
        <h3 style={{ margin: '0 0 24px 0', fontSize: '18px', fontWeight: '600' }}>
          Create New Tuple
        </h3>

        {/* User Section */}
        <div style={{ marginBottom: '24px' }}>
          <label style={{ display: 'block', fontWeight: '600', marginBottom: '8px', color: '#374151' }}>
            User (Subject)
          </label>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <select
              value={userType}
              onChange={(e) => setUserType(e.target.value)}
              style={{
                padding: '10px 12px',
                borderRadius: '6px',
                border: '1px solid #d1d5db',
                fontSize: '14px',
                minWidth: '120px',
              }}
            >
              {USER_TYPES.map((type) => (
                <option key={type} value={type}>
                  {type}:
                </option>
              ))}
            </select>
            <input
              type="text"
              value={userId}
              onChange={(e) => setUserId(e.target.value)}
              placeholder="e.g., alice"
              style={{
                padding: '10px 12px',
                borderRadius: '6px',
                border: '1px solid #d1d5db',
                fontSize: '14px',
                flex: 1,
                minWidth: '150px',
              }}
            />
            <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
              <span style={{ color: '#6b7280' }}>#</span>
              <input
                type="text"
                value={userRelationSuffix}
                onChange={(e) => setUserRelationSuffix(e.target.value)}
                placeholder="relation (optional)"
                style={{
                  padding: '10px 12px',
                  borderRadius: '6px',
                  border: '1px solid #d1d5db',
                  fontSize: '14px',
                  width: '140px',
                }}
              />
            </div>
          </div>
          <div style={{ marginTop: '8px', fontSize: '12px', color: '#6b7280' }}>
            Preview: <code style={{ backgroundColor: '#f3f4f6', padding: '2px 6px', borderRadius: '4px' }}>{buildUser()}</code>
          </div>
        </div>

        {/* Relation Section */}
        <div style={{ marginBottom: '24px' }}>
          <label style={{ display: 'block', fontWeight: '600', marginBottom: '8px', color: '#374151' }}>
            Relation
          </label>
          <select
            value={relation}
            onChange={(e) => setRelation(e.target.value)}
            style={{
              padding: '10px 12px',
              borderRadius: '6px',
              border: '1px solid #d1d5db',
              fontSize: '14px',
              minWidth: '200px',
            }}
          >
            {RELATIONS.map((rel) => (
              <option key={rel} value={rel}>
                {rel}
              </option>
            ))}
          </select>
        </div>

        {/* Object Section */}
        <div style={{ marginBottom: '24px' }}>
          <label style={{ display: 'block', fontWeight: '600', marginBottom: '8px', color: '#374151' }}>
            Object
          </label>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <select
              value={objectType}
              onChange={(e) => setObjectType(e.target.value)}
              style={{
                padding: '10px 12px',
                borderRadius: '6px',
                border: '1px solid #d1d5db',
                fontSize: '14px',
                minWidth: '180px',
              }}
            >
              {OBJECT_TYPES.map((type) => (
                <option key={type} value={type}>
                  {type}:
                </option>
              ))}
            </select>
            <input
              type="text"
              value={objectId}
              onChange={(e) => setObjectId(e.target.value)}
              placeholder="e.g., business_getter"
              style={{
                padding: '10px 12px',
                borderRadius: '6px',
                border: '1px solid #d1d5db',
                fontSize: '14px',
                flex: 1,
                minWidth: '150px',
              }}
            />
          </div>
          <div style={{ marginTop: '8px', fontSize: '12px', color: '#6b7280' }}>
            Preview: <code style={{ backgroundColor: '#f3f4f6', padding: '2px 6px', borderRadius: '4px' }}>{buildObject()}</code>
          </div>
        </div>

        {/* Condition Section */}
        <div style={{ marginBottom: '24px' }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={useCondition}
              onChange={(e) => setUseCondition(e.target.checked)}
              style={{ width: '18px', height: '18px' }}
            />
            <span style={{ fontWeight: '600', color: '#374151' }}>Add Condition</span>
          </label>
          {useCondition && (
            <div style={{ marginTop: '12px', marginLeft: '26px' }}>
              <select
                value={conditionName}
                onChange={(e) => setConditionName(e.target.value)}
                style={{
                  padding: '10px 12px',
                  borderRadius: '6px',
                  border: '1px solid #d1d5db',
                  fontSize: '14px',
                  minWidth: '200px',
                }}
              >
                {CONDITIONS.map((cond) => (
                  <option key={cond} value={cond}>
                    {cond}
                  </option>
                ))}
              </select>
              <p style={{ marginTop: '8px', fontSize: '12px', color: '#6b7280' }}>
                The is_not_restricted condition blocks access when is_restricted=true in the context.
              </p>
            </div>
          )}
        </div>

        {/* Preview */}
        <div
          style={{
            padding: '16px',
            backgroundColor: '#f9fafb',
            borderRadius: '8px',
            marginBottom: '24px',
          }}
        >
          <div style={{ fontSize: '12px', color: '#6b7280', marginBottom: '8px' }}>
            Tuple Preview:
          </div>
          <pre
            style={{
              margin: 0,
              fontSize: '13px',
              fontFamily: 'monospace',
              whiteSpace: 'pre-wrap',
            }}
          >
{JSON.stringify(
  {
    user: buildUser(),
    relation,
    object: buildObject(),
    ...(useCondition ? { condition: { name: conditionName } } : {}),
  },
  null,
  2
)}
          </pre>
        </div>

        {/* Error/Success Messages */}
        {error && (
          <div
            style={{
              padding: '12px',
              backgroundColor: '#fee2e2',
              borderRadius: '8px',
              color: '#991b1b',
              marginBottom: '16px',
              fontSize: '14px',
            }}
          >
            {error}
          </div>
        )}

        {success && (
          <div
            style={{
              padding: '12px',
              backgroundColor: '#d1fae5',
              borderRadius: '8px',
              color: '#065f46',
              marginBottom: '16px',
              fontSize: '14px',
            }}
          >
            Tuple created successfully!
          </div>
        )}

        {/* Submit Button */}
        <button
          type="submit"
          disabled={loading}
          style={{
            padding: '12px 24px',
            backgroundColor: loading ? '#9ca3af' : '#10b981',
            border: 'none',
            borderRadius: '8px',
            color: 'white',
            cursor: loading ? 'not-allowed' : 'pointer',
            fontWeight: '600',
            fontSize: '14px',
          }}
        >
          {loading ? 'Creating...' : 'Create Tuple'}
        </button>
      </div>
    </form>
  );
}
