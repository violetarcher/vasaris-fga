/**
 * Tuples Management Page
 * View, create, and delete FGA tuples
 */

import React, { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/router';
import type { Tuple, FGALog } from '../types/fga';
import TupleList from '../components/TupleList';
import TupleForm from '../components/TupleForm';
import TupleDeleteConfirm from '../components/TupleDeleteConfirm';
import FGADebugPanel from '../components/FGADebugPanel';

type TabType = 'view' | 'create';

export default function TuplesPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<TabType>('view');
  const [tuples, setTuples] = useState<Tuple[]>([]);
  const [loading, setLoading] = useState(true);
  const [operationLoading, setOperationLoading] = useState(false);
  const [tupleToDelete, setTupleToDelete] = useState<Tuple | null>(null);
  const [fgaLogs, setFgaLogs] = useState<FGALog[]>([]);
  const [error, setError] = useState<string | null>(null);

  const fetchTuples = useCallback(async () => {
    setLoading(true);
    setError(null);
    const startTime = Date.now();

    try {
      const response = await fetch('/api/fga/tuples/list');
      if (!response.ok) throw new Error('Failed to fetch tuples');

      const data = await response.json();
      setTuples(data.tuples || []);

      setFgaLogs((prev) => [
        ...prev,
        {
          timestamp: new Date(),
          type: 'list',
          request: { operation: 'read tuples' },
          response: { count: data.count },
          latency: Date.now() - startTime,
          explanation: `Fetched ${data.count} tuples from the FGA store`,
        },
      ]);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTuples();
  }, [fetchTuples]);

  const handleCreateTuple = async (tuple: Tuple) => {
    setOperationLoading(true);
    const startTime = Date.now();

    try {
      const response = await fetch('/api/fga/tuples/write', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tuples: [tuple] }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to create tuple');
      }

      const data = await response.json();

      setFgaLogs((prev) => [
        ...prev,
        {
          timestamp: new Date(),
          type: 'write',
          request: { tuples: [tuple] },
          response: { success: data.success, written: data.written },
          latency: Date.now() - startTime,
          explanation: `Created tuple: ${tuple.user} -> ${tuple.relation} -> ${tuple.object}`,
        },
      ]);

      // Refresh tuple list
      await fetchTuples();
    } catch (err: any) {
      throw err;
    } finally {
      setOperationLoading(false);
    }
  };

  const handleDeleteTuple = async () => {
    if (!tupleToDelete) return;

    setOperationLoading(true);
    const startTime = Date.now();

    try {
      const response = await fetch('/api/fga/tuples/delete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tuples: [tupleToDelete] }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to delete tuple');
      }

      const data = await response.json();

      setFgaLogs((prev) => [
        ...prev,
        {
          timestamp: new Date(),
          type: 'delete',
          request: { tuples: [tupleToDelete] },
          response: { success: data.success, deleted: data.deleted },
          latency: Date.now() - startTime,
          explanation: `Deleted tuple: ${tupleToDelete.user} -> ${tupleToDelete.relation} -> ${tupleToDelete.object}`,
        },
      ]);

      setTupleToDelete(null);
      // Refresh tuple list
      await fetchTuples();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setOperationLoading(false);
    }
  };

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#f9fafb', paddingBottom: '120px' }}>
      {/* Header */}
      <div
        style={{
          backgroundColor: '#1f2937',
          color: 'white',
          padding: '24px',
          boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
        }}
      >
        <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <h1 style={{ margin: 0, fontSize: '24px', fontWeight: '700' }}>Tuple Management</h1>
              <p style={{ margin: '8px 0 0 0', color: '#9ca3af' }}>
                View, create, and delete authorization tuples in the FGA store
              </p>
            </div>
            <button
              onClick={() => router.push('/')}
              style={{
                padding: '8px 16px',
                backgroundColor: '#374151',
                border: 'none',
                borderRadius: '6px',
                color: 'white',
                cursor: 'pointer',
                fontWeight: '500',
              }}
            >
              Back to Home
            </button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '24px' }}>
        {/* Tabs */}
        <div
          style={{
            display: 'flex',
            gap: '4px',
            marginBottom: '24px',
            backgroundColor: '#e5e7eb',
            padding: '4px',
            borderRadius: '8px',
            width: 'fit-content',
          }}
        >
          <button
            onClick={() => setActiveTab('view')}
            style={{
              padding: '10px 20px',
              backgroundColor: activeTab === 'view' ? 'white' : 'transparent',
              border: 'none',
              borderRadius: '6px',
              cursor: 'pointer',
              fontWeight: '500',
              color: activeTab === 'view' ? '#1f2937' : '#6b7280',
              boxShadow: activeTab === 'view' ? '0 1px 3px rgba(0,0,0,0.1)' : 'none',
            }}
          >
            View All ({tuples.length})
          </button>
          <button
            onClick={() => setActiveTab('create')}
            style={{
              padding: '10px 20px',
              backgroundColor: activeTab === 'create' ? 'white' : 'transparent',
              border: 'none',
              borderRadius: '6px',
              cursor: 'pointer',
              fontWeight: '500',
              color: activeTab === 'create' ? '#1f2937' : '#6b7280',
              boxShadow: activeTab === 'create' ? '0 1px 3px rgba(0,0,0,0.1)' : 'none',
            }}
          >
            Create New
          </button>
        </div>

        {/* Error Display */}
        {error && (
          <div
            style={{
              padding: '16px',
              backgroundColor: '#fee2e2',
              borderRadius: '8px',
              color: '#991b1b',
              marginBottom: '24px',
            }}
          >
            <strong>Error:</strong> {error}
            <button
              onClick={() => setError(null)}
              style={{
                marginLeft: '12px',
                backgroundColor: 'transparent',
                border: 'none',
                color: '#991b1b',
                cursor: 'pointer',
                textDecoration: 'underline',
              }}
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Tab Content */}
        {activeTab === 'view' && (
          <TupleList
            tuples={tuples}
            loading={loading}
            onDelete={(tuple) => setTupleToDelete(tuple)}
            onRefresh={fetchTuples}
          />
        )}

        {activeTab === 'create' && (
          <TupleForm onSubmit={handleCreateTuple} loading={operationLoading} />
        )}

        {/* Info Panel */}
        <div
          style={{
            marginTop: '32px',
            padding: '24px',
            backgroundColor: '#dbeafe',
            borderRadius: '12px',
            border: '2px solid #3b82f6',
          }}
        >
          <h3 style={{ margin: '0 0 12px 0', fontSize: '16px', fontWeight: '600', color: '#1e40af' }}>
            About Tuples
          </h3>
          <ul style={{ margin: 0, paddingLeft: '20px', color: '#1e40af', lineHeight: '1.8', fontSize: '14px' }}>
            <li>
              <strong>User</strong>: The subject requesting access (e.g., user:alice, role:admin#member)
            </li>
            <li>
              <strong>Relation</strong>: The relationship between user and object (e.g., member, reader, owner)
            </li>
            <li>
              <strong>Object</strong>: The resource being accessed (e.g., party:acme-corp, role:business_getter)
            </li>
            <li>
              <strong>Condition</strong>: Optional ABAC condition that must be satisfied (e.g., is_not_restricted)
            </li>
          </ul>
          <p style={{ margin: '12px 0 0 0', fontSize: '13px', color: '#1e40af' }}>
            Changes to tuples take effect immediately. Be careful when deleting tuples as it may affect user access.
          </p>
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      {tupleToDelete && (
        <TupleDeleteConfirm
          tuple={tupleToDelete}
          onConfirm={handleDeleteTuple}
          onCancel={() => setTupleToDelete(null)}
          loading={operationLoading}
        />
      )}

      {/* FGA Debug Panel */}
      <FGADebugPanel logs={fgaLogs} onClear={() => setFgaLogs([])} />
    </div>
  );
}
