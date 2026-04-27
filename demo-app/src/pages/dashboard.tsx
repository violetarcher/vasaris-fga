/**
 * Dashboard Page - Party Listing
 * Shows all parties the current persona can access
 */

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import { PERSONAS, SAMPLE_PARTIES, check } from '../lib/fga-client';
import FGADebugPanel, { FGALog } from '../components/FGADebugPanel';

export default function Dashboard() {
  const router = useRouter();
  const { persona: personaId } = router.query;
  const persona = personaId ? PERSONAS[personaId as string] : PERSONAS.alice;

  const [accessibleParties, setAccessibleParties] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [fgaLogs, setFgaLogs] = useState<FGALog[]>([]);

  useEffect(() => {
    if (!persona) return;

    const checkAccess = async () => {
      setLoading(true);
      const results = [];

      for (const party of SAMPLE_PARTIES) {
        const response = await check({
          user: persona.userId,
          relation: 'can_read',
          object: `party:${party.id}`,
        });

        // Log the check
        setFgaLogs((prev) => [
          ...prev,
          {
            timestamp: new Date(),
            type: 'check',
            request: {
              user: persona.userId,
              relation: 'can_read',
              object: `party:${party.id}`,
            },
            response,
            latency: response.latency || 0,
          },
        ]);

        if (response.allowed) {
          results.push(party);
        }
      }

      setAccessibleParties(results);
      setLoading(false);
    };

    checkAccess();
  }, [persona]);

  const handlePartyClick = (partyId: string) => {
    router.push(`/party/${partyId}?persona=${personaId}`);
  };

  const handlePersonaChange = () => {
    router.push('/');
  };

  if (!persona) {
    return <div>Loading...</div>;
  }

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#f9fafb', paddingBottom: '100px' }}>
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
      <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '48px 24px' }}>
        {loading ? (
          <div style={{ textAlign: 'center', padding: '48px' }}>
            <div style={{ fontSize: '48px', marginBottom: '16px' }}>⏳</div>
            <p style={{ color: '#6b7280' }}>Checking permissions...</p>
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
              </div>
            ) : (
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
                  gap: '24px',
                }}
              >
                {accessibleParties.map((party) => (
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
                      border: '2px solid transparent',
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.transform = 'translateY(-4px)';
                      e.currentTarget.style.boxShadow = '0 8px 12px rgba(0,0,0,0.15)';
                      e.currentTarget.style.borderColor = persona.color;
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.transform = 'translateY(0)';
                      e.currentTarget.style.boxShadow = '0 2px 4px rgba(0,0,0,0.1)';
                      e.currentTarget.style.borderColor = 'transparent';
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

                    {party.confidential && (
                      <div
                        style={{
                          display: 'inline-block',
                          padding: '4px 8px',
                          backgroundColor: '#fef3c7',
                          color: '#92400e',
                          borderRadius: '4px',
                          fontSize: '12px',
                          fontWeight: '500',
                        }}
                      >
                        🔒 Confidential
                      </div>
                    )}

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
                      View Details →
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </div>

      {/* FGA Debug Panel */}
      <FGADebugPanel logs={fgaLogs} onClear={() => setFgaLogs([])} />
    </div>
  );
}
