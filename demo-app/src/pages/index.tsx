/**
 * Home Page - Persona Selector
 * Allows switching between demo personas to see different permission views
 */

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import { PERSONAS } from '../lib/fga-client';
import { writeTuples, deleteTuples, listTuples } from '../lib/fga-api';

export default function Home() {
  const router = useRouter();
  const [selectedPersona, setSelectedPersona] = useState('alice');
  const [frankHasAccess, setFrankHasAccess] = useState<boolean | null>(null);
  const [frankExpiry, setFrankExpiry] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  // Check if Frank has temporal access
  useEffect(() => {
    checkFrankAccess();
  }, []);

  const checkFrankAccess = async () => {
    try {
      const result = await listTuples();
      const frankTuple = result.tuples.find(
        (t) => t.user === 'user:frank' && t.relation === 'temp_reader' && t.object === 'party:tech-startup'
      );
      if (frankTuple) {
        setFrankHasAccess(true);
        // Extract expiry from condition context if available
        const expiry = (frankTuple as any).condition?.context?.expiry;
        setFrankExpiry(expiry || null);
      } else {
        setFrankHasAccess(false);
        setFrankExpiry(null);
      }
    } catch (error) {
      console.error('Error checking Frank access:', error);
    }
  };

  const handleGrantAccess = async (e: React.MouseEvent) => {
    e.stopPropagation(); // Don't trigger persona selection
    setIsLoading(true);
    try {
      // Grant access for 1 month from now
      const expiry = new Date();
      expiry.setMonth(expiry.getMonth() + 1);

      await writeTuples([{
        user: 'user:frank',
        relation: 'temp_reader',
        object: 'party:tech-startup',
        condition: {
          name: 'is_not_expired',
          context: {
            expiry: expiry.toISOString(),
          },
        },
      }]);

      // Refresh state from FGA to confirm
      await checkFrankAccess();
    } catch (error) {
      console.error('Error granting access:', error);
    }
    setIsLoading(false);
  };

  const handleRevokeAccess = async (e: React.MouseEvent) => {
    e.stopPropagation(); // Don't trigger persona selection
    setIsLoading(true);
    try {
      // Must include condition name for conditional tuple deletion
      await deleteTuples([{
        user: 'user:frank',
        relation: 'temp_reader',
        object: 'party:tech-startup',
        condition: {
          name: 'is_not_expired',
        },
      }]);

      // Refresh state from FGA to confirm
      await checkFrankAccess();
    } catch (error) {
      console.error('Error revoking access:', error);
    }
    setIsLoading(false);
  };

  const handlePersonaSelect = (personaId: string) => {
    setSelectedPersona(personaId);
    router.push(`/dashboard?persona=${personaId}`);
  };

  const formatExpiry = (isoDate: string) => {
    const date = new Date(isoDate);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#f9fafb' }}>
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
          <h1 style={{ margin: 0, fontSize: '28px', fontWeight: '700' }}>
            CIS Permissions - FGA Demo
          </h1>
          <p style={{ margin: '8px 0 0 0', color: '#9ca3af' }}>
            Demonstrating RBAC, ReBAC, ABAC, and field-level authorization
          </p>
        </div>
      </div>

      {/* Main Content */}
      <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '48px 24px' }}>
        {/* Quick Actions */}
        <div
          style={{
            display: 'flex',
            gap: '16px',
            marginBottom: '32px',
            justifyContent: 'center',
            flexWrap: 'wrap',
          }}
        >
          <button
            onClick={() => router.push('/tuples')}
            style={{
              padding: '16px 32px',
              backgroundColor: '#3b82f6',
              border: 'none',
              borderRadius: '12px',
              color: 'white',
              cursor: 'pointer',
              fontWeight: '600',
              fontSize: '16px',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              boxShadow: '0 4px 6px rgba(59, 130, 246, 0.3)',
              transition: 'all 0.2s',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = 'translateY(-2px)';
              e.currentTarget.style.boxShadow = '0 6px 12px rgba(59, 130, 246, 0.4)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = 'translateY(0)';
              e.currentTarget.style.boxShadow = '0 4px 6px rgba(59, 130, 246, 0.3)';
            }}
          >
            <span style={{ fontSize: '20px' }}>📋</span>
            Manage Tuples
          </button>

          <button
            onClick={() => router.push('/what-if')}
            style={{
              padding: '16px 32px',
              backgroundColor: '#8b5cf6',
              border: 'none',
              borderRadius: '12px',
              color: 'white',
              cursor: 'pointer',
              fontWeight: '600',
              fontSize: '16px',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              boxShadow: '0 4px 6px rgba(139, 92, 246, 0.3)',
              transition: 'all 0.2s',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = 'translateY(-2px)';
              e.currentTarget.style.boxShadow = '0 6px 12px rgba(139, 92, 246, 0.4)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = 'translateY(0)';
              e.currentTarget.style.boxShadow = '0 4px 6px rgba(139, 92, 246, 0.3)';
            }}
          >
            <span style={{ fontSize: '20px' }}>🧪</span>
            What-If Scenarios
          </button>
        </div>

        <div style={{ textAlign: 'center', marginBottom: '48px' }}>
          <h2 style={{ fontSize: '24px', fontWeight: '600', marginBottom: '16px' }}>
            Select a Persona
          </h2>
          <p style={{ color: '#6b7280', fontSize: '16px' }}>
            Choose a user to see how permissions work for different roles
          </p>
        </div>

        {/* Persona Cards */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
            gap: '24px',
          }}
        >
          {Object.values(PERSONAS).map((persona) => (
            <div
              key={persona.id}
              onClick={() => handlePersonaSelect(persona.id)}
              style={{
                backgroundColor: 'white',
                padding: '24px',
                borderRadius: '12px',
                boxShadow: '0 4px 6px rgba(0,0,0,0.1)',
                cursor: 'pointer',
                border: `3px solid ${selectedPersona === persona.id ? persona.color : 'transparent'}`,
                transition: 'all 0.2s',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.transform = 'translateY(-4px)';
                e.currentTarget.style.boxShadow = '0 8px 12px rgba(0,0,0,0.15)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = 'translateY(0)';
                e.currentTarget.style.boxShadow = '0 4px 6px rgba(0,0,0,0.1)';
              }}
            >
              <div
                style={{
                  width: '48px',
                  height: '48px',
                  borderRadius: '50%',
                  backgroundColor: `${persona.color}20`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: '16px',
                  fontSize: '24px',
                }}
              >
                {persona.id === 'alice' && '👩‍💼'}
                {persona.id === 'bob' && '👤'}
                {persona.id === 'charlie' && '👨‍💻'}
                {persona.id === 'dana' && '👩‍🔧'}
                {persona.id === 'eve' && '👩‍💻'}
                {persona.id === 'frank' && '👷'}
              </div>

              <h3
                style={{
                  fontSize: '18px',
                  fontWeight: '600',
                  marginBottom: '8px',
                  color: persona.color,
                }}
              >
                {persona.name}
              </h3>

              <div style={{ marginBottom: '12px' }}>
                {persona.role.map((role, index) => (
                  <span
                    key={index}
                    style={{
                      display: 'inline-block',
                      padding: '4px 8px',
                      backgroundColor: `${persona.color}20`,
                      color: persona.color,
                      borderRadius: '4px',
                      fontSize: '12px',
                      fontWeight: '500',
                      marginRight: '4px',
                      marginBottom: '4px',
                    }}
                  >
                    {role}
                  </span>
                ))}
              </div>

              <p style={{ color: '#6b7280', fontSize: '14px', lineHeight: '1.5', margin: 0 }}>
                {persona.description}
              </p>

              {/* Temporal Access Control for Frank */}
              {persona.id === 'frank' && (
                <div
                  style={{
                    marginTop: '16px',
                    padding: '12px',
                    backgroundColor: frankHasAccess ? '#f0fdf4' : '#fef2f2',
                    borderRadius: '8px',
                    border: `1px solid ${frankHasAccess ? '#86efac' : '#fecaca'}`,
                  }}
                  onClick={(e) => e.stopPropagation()}
                >
                  <div style={{ fontSize: '12px', fontWeight: '600', marginBottom: '8px', color: frankHasAccess ? '#166534' : '#991b1b' }}>
                    ⏱️ Temporal Access: {frankHasAccess === null ? 'Loading...' : frankHasAccess ? 'Active' : 'None'}
                  </div>

                  {frankHasAccess && frankExpiry && (
                    <div style={{ fontSize: '11px', color: '#6b7280', marginBottom: '8px' }}>
                      Expires: {formatExpiry(frankExpiry)}
                    </div>
                  )}

                  <div style={{ display: 'flex', gap: '8px' }}>
                    {frankHasAccess ? (
                      <button
                        onClick={handleRevokeAccess}
                        disabled={isLoading}
                        style={{
                          padding: '6px 12px',
                          backgroundColor: '#ef4444',
                          border: 'none',
                          borderRadius: '4px',
                          color: 'white',
                          fontSize: '11px',
                          fontWeight: '500',
                          cursor: isLoading ? 'not-allowed' : 'pointer',
                          opacity: isLoading ? 0.7 : 1,
                        }}
                      >
                        {isLoading ? 'Revoking...' : 'Revoke Access'}
                      </button>
                    ) : (
                      <button
                        onClick={handleGrantAccess}
                        disabled={isLoading || frankHasAccess === null}
                        style={{
                          padding: '6px 12px',
                          backgroundColor: '#10b981',
                          border: 'none',
                          borderRadius: '4px',
                          color: 'white',
                          fontSize: '11px',
                          fontWeight: '500',
                          cursor: isLoading ? 'not-allowed' : 'pointer',
                          opacity: isLoading ? 0.7 : 1,
                        }}
                      >
                        {isLoading ? 'Granting...' : 'Grant 1 Month Access'}
                      </button>
                    )}
                  </div>

                  <div style={{ fontSize: '10px', color: '#9ca3af', marginTop: '8px' }}>
                    Grants temp_reader on party:tech-startup
                  </div>
                </div>
              )}

              <div
                style={{
                  marginTop: '16px',
                  paddingTop: '16px',
                  borderTop: '1px solid #e5e7eb',
                  fontSize: '12px',
                  color: '#9ca3af',
                  fontFamily: 'monospace',
                }}
              >
                {persona.userId}
              </div>
            </div>
          ))}
        </div>

        {/* Info Box */}
        <div
          style={{
            marginTop: '48px',
            padding: '24px',
            backgroundColor: '#dbeafe',
            borderRadius: '8px',
            border: '2px solid #3b82f6',
          }}
        >
          <h3 style={{ fontSize: '18px', fontWeight: '600', marginBottom: '12px', color: '#1e40af' }}>
            About This Demo
          </h3>
          <ul style={{ margin: 0, paddingLeft: '20px', color: '#1e40af', lineHeight: '1.8' }}>
            <li>
              <strong>RBAC</strong>: Role-based access via resource_type grants
            </li>
            <li>
              <strong>ReBAC</strong>: Relationship-based (assignee for employees, owner for customers)
            </li>
            <li>
              <strong>ABAC</strong>: Attribute-based (is_restricted context blocks global role grants)
            </li>
            <li>
              <strong>Field-Level</strong>: Sensitivity tiers (public, standard, sensitive)
            </li>
            <li>
              <strong>Temporal</strong>: Time-limited access with expiry (see Frank's card above)
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
}
