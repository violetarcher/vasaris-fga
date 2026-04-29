/**
 * Dashboard Page - Party Listing
 * Shows all parties the current persona can access
 * Enhanced with ABAC context toggle
 */

import React, { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/router';
import { PERSONAS, SAMPLE_PARTIES } from '../lib/fga-client';
import { checkPermission, getCheckExplanation } from '../lib/fga-api';
import type { FGALog } from '../types/fga';
import FGADebugPanel from '../components/FGADebugPanel';
import ABACContextToggle from '../components/ABACContextToggle';

export default function Dashboard() {
  const router = useRouter();
  const { persona: personaId } = router.query;
  const persona = personaId ? PERSONAS[personaId as string] : PERSONAS.alice;

  const [accessibleParties, setAccessibleParties] = useState<any[]>([]);
  const [partyPermissions, setPartyPermissions] = useState<Record<string, { canRead: boolean; canWrite: boolean }>>({});
  const [loading, setLoading] = useState(true);
  const [fgaLogs, setFgaLogs] = useState<FGALog[]>([]);
  const [isRestricted, setIsRestricted] = useState(false);

  const checkAccess = useCallback(async () => {
    if (!persona) return;

    setLoading(true);
    setFgaLogs([]);
    const results = [];
    const permissions: Record<string, { canRead: boolean; canWrite: boolean }> = {};

    for (const party of SAMPLE_PARTIES) {
      // For confidential parties, use is_restricted=true context
      // For normal parties, use the toggle state
      const contextValue = party.confidential ? true : isRestricted;

      // Include current_time for temporal access checks
      const currentTime = new Date().toISOString();

      // Check can_read
      const readRequest = {
        user: persona.userId,
        relation: 'can_read',
        object: `party:${party.id}`,
        context: { is_restricted: contextValue, current_time: currentTime },
      };

      const readResponse = await checkPermission(readRequest);

      // Log the read check
      setFgaLogs((prev) => [
        ...prev,
        {
          timestamp: new Date(),
          type: 'check',
          request: readRequest,
          response: readResponse,
          latency: readResponse.latency || 0,
          explanation: getCheckExplanation(readRequest),
        },
      ]);

      // Check can_write
      const writeRequest = {
        user: persona.userId,
        relation: 'can_write',
        object: `party:${party.id}`,
        context: { is_restricted: contextValue, current_time: currentTime },
      };

      const writeResponse = await checkPermission(writeRequest);

      // Log the write check
      setFgaLogs((prev) => [
        ...prev,
        {
          timestamp: new Date(),
          type: 'check',
          request: writeRequest,
          response: writeResponse,
          latency: writeResponse.latency || 0,
          explanation: getCheckExplanation(writeRequest),
        },
      ]);

      permissions[party.id] = {
        canRead: readResponse.allowed,
        canWrite: writeResponse.allowed,
      };

      if (readResponse.allowed) {
        results.push(party);
      }
    }

    setPartyPermissions(permissions);
    setAccessibleParties(results);
    setLoading(false);
  }, [persona, isRestricted]);

  useEffect(() => {
    checkAccess();
  }, [checkAccess]);

  const handlePartyClick = (partyId: string) => {
    router.push(`/party/${partyId}?persona=${personaId}&restricted=${isRestricted}`);
  };

  const handlePersonaChange = () => {
    router.push('/');
  };

  const handleContextToggle = (value: boolean) => {
    setIsRestricted(value);
  };

  if (!persona) {
    return <div>Loading...</div>;
  }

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
              <h1 style={{ margin: 0, fontSize: '24px', fontWeight: '700' }}>Party Dashboard</h1>
              <p style={{ margin: '8px 0 0 0', color: '#9ca3af' }}>
                Viewing as: <span style={{ color: persona.color, fontWeight: '600' }}>{persona.name}</span>
              </p>
            </div>
            <button
              onClick={handlePersonaChange}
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
              Change Persona
            </button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '24px' }}>
        {/* ABAC Context Toggle */}
        <div style={{ marginBottom: '24px' }}>
          <ABACContextToggle
            isRestricted={isRestricted}
            onChange={handleContextToggle}
            disabled={loading}
          />
        </div>

        {loading ? (
          <div style={{ textAlign: 'center', padding: '48px' }}>
            <div style={{ fontSize: '48px', marginBottom: '16px' }}>
              <span style={{ display: 'inline-block', animation: 'spin 1s linear infinite' }}>⏳</span>
            </div>
            <p style={{ color: '#6b7280' }}>Checking permissions with is_restricted={String(isRestricted)}...</p>
          </div>
        ) : (
          <>
            {/* Stats */}
            <div style={{ marginBottom: '32px' }}>
              <div
                style={{
                  backgroundColor: 'white',
                  padding: '24px',
                  borderRadius: '12px',
                  boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
                }}
              >
                <div style={{ fontSize: '14px', color: '#6b7280', marginBottom: '8px' }}>
                  Accessible Parties
                </div>
                <div style={{ fontSize: '36px', fontWeight: '700', color: persona.color }}>
                  {accessibleParties.length} / {SAMPLE_PARTIES.length}
                </div>
                {isRestricted && (
                  <div style={{ marginTop: '8px', fontSize: '12px', color: '#f59e0b' }}>
                    Restricted mode active - some global grants may be blocked
                  </div>
                )}
              </div>
            </div>

            {/* Party List */}
            {accessibleParties.length === 0 ? (
              <div
                style={{
                  backgroundColor: 'white',
                  padding: '48px',
                  borderRadius: '12px',
                  boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
                  textAlign: 'center',
                }}
              >
                <div style={{ fontSize: '48px', marginBottom: '16px' }}>🔒</div>
                <p style={{ color: '#6b7280', fontSize: '18px' }}>
                  No parties accessible with your current permissions
                </p>
                {isRestricted && (
                  <p style={{ color: '#f59e0b', fontSize: '14px', marginTop: '8px' }}>
                    Try toggling off "is_restricted" to see if global role grants would apply
                  </p>
                )}
              </div>
            ) : (
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
                  gap: '24px',
                }}
              >
                {accessibleParties.map((party) => {
                  const perms = partyPermissions[party.id] || { canRead: false, canWrite: false };
                  return (
                    <div
                      key={party.id}
                      onClick={() => handlePartyClick(party.id)}
                      style={{
                        backgroundColor: 'white',
                        padding: '24px',
                        borderRadius: '12px',
                        boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
                        cursor: 'pointer',
                        transition: 'all 0.2s',
                        border: `2px solid ${perms.canWrite ? '#10b981' : 'transparent'}`,
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.transform = 'translateY(-4px)';
                        e.currentTarget.style.boxShadow = '0 8px 12px rgba(0,0,0,0.15)';
                        if (!perms.canWrite) e.currentTarget.style.borderColor = persona.color;
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.transform = 'translateY(0)';
                        e.currentTarget.style.boxShadow = '0 2px 4px rgba(0,0,0,0.1)';
                        if (!perms.canWrite) e.currentTarget.style.borderColor = 'transparent';
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', marginBottom: '12px' }}>
                        <div
                          style={{
                            width: '40px',
                            height: '40px',
                            borderRadius: '50%',
                            backgroundColor: `${persona.color}20`,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            marginRight: '12px',
                            fontSize: '20px',
                          }}
                        >
                          {party.type === 'Individual' ? '👤' : '🏢'}
                        </div>
                        <div style={{ flex: 1 }}>
                          <h3 style={{ margin: 0, fontSize: '16px', fontWeight: '600' }}>
                            {party.name}
                          </h3>
                          <p style={{ margin: '4px 0 0 0', fontSize: '12px', color: '#6b7280' }}>
                            {party.type}
                          </p>
                        </div>
                      </div>

                      {/* Permission badges */}
                      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '8px' }}>
                        {party.confidential && (
                          <span
                            style={{
                              display: 'inline-block',
                              padding: '4px 8px',
                              backgroundColor: '#fef3c7',
                              color: '#92400e',
                              borderRadius: '4px',
                              fontSize: '11px',
                              fontWeight: '500',
                            }}
                          >
                            🔒 Confidential
                          </span>
                        )}
                        <span
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px',
                            padding: '4px 8px',
                            backgroundColor: '#dbeafe',
                            color: '#1e40af',
                            borderRadius: '4px',
                            fontSize: '11px',
                            fontWeight: '500',
                          }}
                        >
                          👁️ Read
                        </span>
                        {perms.canWrite ? (
                          <span
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '4px',
                              padding: '4px 8px',
                              backgroundColor: '#d1fae5',
                              color: '#065f46',
                              borderRadius: '4px',
                              fontSize: '11px',
                              fontWeight: '500',
                            }}
                          >
                            ✏️ Write
                          </span>
                        ) : (
                          <span
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '4px',
                              padding: '4px 8px',
                              backgroundColor: '#f3f4f6',
                              color: '#9ca3af',
                              borderRadius: '4px',
                              fontSize: '11px',
                              fontWeight: '500',
                            }}
                          >
                            🚫 Read-only
                          </span>
                        )}
                      </div>

                      <div
                        style={{
                          marginTop: '12px',
                          paddingTop: '12px',
                          borderTop: '1px solid #e5e7eb',
                          fontSize: '12px',
                          color: persona.color,
                          fontWeight: '500',
                        }}
                      >
                        {perms.canWrite ? '✏️ View & Edit' : '👁️ View Details'}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Denied Parties Info */}
            {accessibleParties.length < SAMPLE_PARTIES.length && (
              <div
                style={{
                  marginTop: '24px',
                  padding: '16px',
                  backgroundColor: '#fee2e2',
                  borderRadius: '8px',
                  border: '2px solid #fca5a5',
                }}
              >
                <h4 style={{ margin: '0 0 8px 0', color: '#991b1b', fontSize: '14px' }}>
                  Denied Access ({SAMPLE_PARTIES.length - accessibleParties.length} parties)
                </h4>
                <ul style={{ margin: 0, paddingLeft: '20px', color: '#b91c1c', fontSize: '13px' }}>
                  {SAMPLE_PARTIES.filter((p) => !accessibleParties.find((ap) => ap.id === p.id)).map(
                    (party) => (
                      <li key={party.id}>
                        <strong>{party.name}</strong>
                        {party.confidential && ' (Confidential - requires explicit grant)'}
                      </li>
                    )
                  )}
                </ul>
              </div>
            )}
          </>
        )}
      </div>

      {/* FGA Debug Panel */}
      <FGADebugPanel
        logs={fgaLogs}
        onClear={() => setFgaLogs([])}
        context={{ is_restricted: isRestricted }}
      />
    </div>
  );
}
