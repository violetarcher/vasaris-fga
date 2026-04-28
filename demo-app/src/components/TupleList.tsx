/**
 * Tuple List Component
 * Displays all tuples with filtering and delete functionality
 */

import React, { useState, useMemo } from 'react';
import type { Tuple } from '../types/fga';

interface TupleListProps {
  tuples: Tuple[];
  loading: boolean;
  onDelete: (tuple: Tuple) => void;
  onRefresh: () => void;
}

export default function TupleList({ tuples, loading, onDelete, onRefresh }: TupleListProps) {
  const [filterType, setFilterType] = useState<string>('');
  const [filterRelation, setFilterRelation] = useState<string>('');
  const [searchTerm, setSearchTerm] = useState('');

  // Extract unique object types and relations
  const objectTypes = useMemo(() => {
    const types = new Set<string>();
    tuples.forEach((t) => {
      const type = t.object.split(':')[0];
      types.add(type);
    });
    return Array.from(types).sort();
  }, [tuples]);

  const relations = useMemo(() => {
    const rels = new Set<string>();
    tuples.forEach((t) => rels.add(t.relation));
    return Array.from(rels).sort();
  }, [tuples]);

  // Filter tuples
  const filteredTuples = useMemo(() => {
    return tuples.filter((t) => {
      if (filterType && !t.object.startsWith(`${filterType}:`)) return false;
      if (filterRelation && t.relation !== filterRelation) return false;
      if (searchTerm) {
        const search = searchTerm.toLowerCase();
        if (
          !t.user.toLowerCase().includes(search) &&
          !t.relation.toLowerCase().includes(search) &&
          !t.object.toLowerCase().includes(search)
        ) {
          return false;
        }
      }
      return true;
    });
  }, [tuples, filterType, filterRelation, searchTerm]);

  // Group tuples by object type
  const groupedTuples = useMemo(() => {
    const groups: Record<string, Tuple[]> = {};
    filteredTuples.forEach((t) => {
      const type = t.object.split(':')[0];
      if (!groups[type]) groups[type] = [];
      groups[type].push(t);
    });
    return groups;
  }, [filteredTuples]);

  const getTypeColor = (type: string) => {
    const colors: Record<string, string> = {
      user: '#3b82f6',
      role: '#8b5cf6',
      party: '#10b981',
      resource_type: '#f59e0b',
      customer: '#ec4899',
      note: '#06b6d4',
      phone: '#84cc16',
      bidding_agent: '#f97316',
      party_public_fields: '#6366f1',
      party_standard_fields: '#14b8a6',
      party_sensitive_fields: '#ef4444',
      employee: '#a855f7',
      party_alias: '#d946ef',
    };
    return colors[type] || '#6b7280';
  };

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '48px' }}>
        <div style={{ fontSize: '48px', marginBottom: '16px' }}>⏳</div>
        <p style={{ color: '#6b7280' }}>Loading tuples...</p>
      </div>
    );
  }

  return (
    <div>
      {/* Filters */}
      <div
        style={{
          display: 'flex',
          gap: '12px',
          marginBottom: '24px',
          flexWrap: 'wrap',
          alignItems: 'center',
        }}
      >
        <div>
          <label style={{ fontSize: '12px', color: '#6b7280', display: 'block', marginBottom: '4px' }}>
            Object Type
          </label>
          <select
            value={filterType}
            onChange={(e) => setFilterType(e.target.value)}
            style={{
              padding: '8px 12px',
              borderRadius: '6px',
              border: '1px solid #d1d5db',
              fontSize: '14px',
              minWidth: '150px',
            }}
          >
            <option value="">All Types</option>
            {objectTypes.map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label style={{ fontSize: '12px', color: '#6b7280', display: 'block', marginBottom: '4px' }}>
            Relation
          </label>
          <select
            value={filterRelation}
            onChange={(e) => setFilterRelation(e.target.value)}
            style={{
              padding: '8px 12px',
              borderRadius: '6px',
              border: '1px solid #d1d5db',
              fontSize: '14px',
              minWidth: '150px',
            }}
          >
            <option value="">All Relations</option>
            {relations.map((rel) => (
              <option key={rel} value={rel}>
                {rel}
              </option>
            ))}
          </select>
        </div>

        <div style={{ flex: 1, minWidth: '200px' }}>
          <label style={{ fontSize: '12px', color: '#6b7280', display: 'block', marginBottom: '4px' }}>
            Search
          </label>
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search tuples..."
            style={{
              padding: '8px 12px',
              borderRadius: '6px',
              border: '1px solid #d1d5db',
              fontSize: '14px',
              width: '100%',
            }}
          />
        </div>

        <div style={{ alignSelf: 'flex-end' }}>
          <button
            onClick={onRefresh}
            style={{
              padding: '8px 16px',
              backgroundColor: '#3b82f6',
              border: 'none',
              borderRadius: '6px',
              color: 'white',
              cursor: 'pointer',
              fontWeight: '500',
            }}
          >
            Refresh
          </button>
        </div>
      </div>

      {/* Stats */}
      <div
        style={{
          display: 'flex',
          gap: '16px',
          marginBottom: '24px',
          flexWrap: 'wrap',
        }}
      >
        <div
          style={{
            padding: '12px 16px',
            backgroundColor: '#f3f4f6',
            borderRadius: '8px',
            fontSize: '14px',
          }}
        >
          <strong>{filteredTuples.length}</strong> tuples
          {filteredTuples.length !== tuples.length && (
            <span style={{ color: '#6b7280' }}> (of {tuples.length} total)</span>
          )}
        </div>
        <div
          style={{
            padding: '12px 16px',
            backgroundColor: '#f3f4f6',
            borderRadius: '8px',
            fontSize: '14px',
          }}
        >
          <strong>{Object.keys(groupedTuples).length}</strong> object types
        </div>
      </div>

      {/* Tuple Groups */}
      {Object.entries(groupedTuples).map(([type, typeTuples]) => (
        <div
          key={type}
          style={{
            marginBottom: '24px',
            backgroundColor: 'white',
            borderRadius: '12px',
            boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
            overflow: 'hidden',
          }}
        >
          {/* Group Header */}
          <div
            style={{
              padding: '12px 16px',
              backgroundColor: getTypeColor(type),
              color: 'white',
              fontWeight: '600',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <span>{type}</span>
            <span
              style={{
                backgroundColor: 'rgba(255,255,255,0.2)',
                padding: '2px 8px',
                borderRadius: '12px',
                fontSize: '12px',
              }}
            >
              {typeTuples.length} tuples
            </span>
          </div>

          {/* Tuple Rows */}
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
              <thead>
                <tr style={{ backgroundColor: '#f9fafb' }}>
                  <th style={{ padding: '10px 12px', textAlign: 'left', fontWeight: '600', borderBottom: '1px solid #e5e7eb' }}>
                    User
                  </th>
                  <th style={{ padding: '10px 12px', textAlign: 'left', fontWeight: '600', borderBottom: '1px solid #e5e7eb' }}>
                    Relation
                  </th>
                  <th style={{ padding: '10px 12px', textAlign: 'left', fontWeight: '600', borderBottom: '1px solid #e5e7eb' }}>
                    Object
                  </th>
                  <th style={{ padding: '10px 12px', textAlign: 'left', fontWeight: '600', borderBottom: '1px solid #e5e7eb' }}>
                    Condition
                  </th>
                  <th style={{ padding: '10px 12px', textAlign: 'center', fontWeight: '600', borderBottom: '1px solid #e5e7eb', width: '80px' }}>
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody>
                {typeTuples.map((tuple, idx) => (
                  <tr
                    key={idx}
                    style={{
                      borderBottom: idx < typeTuples.length - 1 ? '1px solid #e5e7eb' : 'none',
                    }}
                  >
                    <td style={{ padding: '10px 12px' }}>
                      <code
                        style={{
                          backgroundColor: '#f3f4f6',
                          padding: '2px 6px',
                          borderRadius: '4px',
                          fontSize: '12px',
                        }}
                      >
                        {tuple.user}
                      </code>
                    </td>
                    <td style={{ padding: '10px 12px' }}>
                      <span
                        style={{
                          backgroundColor: '#dbeafe',
                          color: '#1e40af',
                          padding: '2px 8px',
                          borderRadius: '4px',
                          fontSize: '12px',
                          fontWeight: '500',
                        }}
                      >
                        {tuple.relation}
                      </span>
                    </td>
                    <td style={{ padding: '10px 12px' }}>
                      <code
                        style={{
                          backgroundColor: '#f3f4f6',
                          padding: '2px 6px',
                          borderRadius: '4px',
                          fontSize: '12px',
                        }}
                      >
                        {tuple.object}
                      </code>
                    </td>
                    <td style={{ padding: '10px 12px' }}>
                      {tuple.condition ? (
                        <span
                          style={{
                            backgroundColor: '#fef3c7',
                            color: '#92400e',
                            padding: '2px 8px',
                            borderRadius: '4px',
                            fontSize: '11px',
                          }}
                        >
                          {tuple.condition.name}
                        </span>
                      ) : (
                        <span style={{ color: '#9ca3af', fontSize: '12px' }}>-</span>
                      )}
                    </td>
                    <td style={{ padding: '10px 12px', textAlign: 'center' }}>
                      <button
                        onClick={() => onDelete(tuple)}
                        style={{
                          padding: '4px 8px',
                          backgroundColor: '#fee2e2',
                          border: 'none',
                          borderRadius: '4px',
                          color: '#991b1b',
                          cursor: 'pointer',
                          fontSize: '11px',
                          fontWeight: '500',
                        }}
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ))}

      {filteredTuples.length === 0 && (
        <div
          style={{
            textAlign: 'center',
            padding: '48px',
            backgroundColor: 'white',
            borderRadius: '12px',
            boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
          }}
        >
          <div style={{ fontSize: '48px', marginBottom: '16px' }}>📭</div>
          <p style={{ color: '#6b7280' }}>No tuples match your filters</p>
        </div>
      )}
    </div>
  );
}
