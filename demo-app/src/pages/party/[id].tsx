/**
 * Party Detail Page
 * Shows party details with field-level visibility based on permissions
 * Enhanced with ABAC context toggle
 */

import React, { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/router';
import { PERSONAS, SAMPLE_PARTIES, PARTY_FIELD_GROUPS } from '../../lib/fga-client';
import { checkPermission, getCheckExplanation } from '../../lib/fga-api';
import type { FGALog } from '../../types/fga';
import PermissionIndicator from '../../components/PermissionIndicator';
import FGADebugPanel from '../../components/FGADebugPanel';
import ABACContextToggle from '../../components/ABACContextToggle';

export default function PartyDetail() {
  const router = useRouter();
  const { id: partyId, persona: personaId, restricted } = router.query;
  const persona = personaId ? PERSONAS[personaId as string] : PERSONAS.alice;
  const party = SAMPLE_PARTIES.find((p) => p.id === partyId);

  const [fieldPermissions, setFieldPermissions] = useState<Record<string, { read: boolean; write: boolean }>>({});
  const [loading, setLoading] = useState(true);
  const [fgaLogs, setFgaLogs] = useState<FGALog[]>([]);
  const [isRestricted, setIsRestricted] = useState(false);

  // Initialize isRestricted from URL query or party's confidential status
  useEffect(() => {
    if (restricted === 'true' || party?.confidential) {
      setIsRestricted(true);
    }
  }, [restricted, party?.confidential]);

  const checkFieldPermissions = useCallback(async () => {
    if (!persona || !partyId) return;

    setLoading(true);
    setFgaLogs([]);
    const permissions: Record<string, { read: boolean; write: boolean }> = {};

    // Check access to each field group
    for (const group of PARTY_FIELD_GROUPS) {
      // Object naming matches store.fga.yaml: party_standard_fields:acme-corp, etc.
      const objectId = `party_${group.sensitivity}_fields:${partyId}`;

      const readRequest = {
        user: persona.userId,
        relation: 'can_read',
        object: objectId,
        context: { is_restricted: isRestricted },
      };

      const writeRequest = {
        user: persona.userId,
        relation: 'can_write',
        object: objectId,
        context: { is_restricted: isRestricted },
      };

      const readResponse = await checkPermission(readRequest);
      const writeResponse = await checkPermission(writeRequest);

      // Log the checks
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
        {
          timestamp: new Date(),
          type: 'check',
          request: writeRequest,
          response: writeResponse,
          latency: writeResponse.latency || 0,
          explanation: getCheckExplanation(writeRequest),
        },
      ]);

      permissions[group.sensitivity] = {
        read: readResponse.allowed,
        write: writeResponse.allowed,
      };
    }

    setFieldPermissions(permissions);
    setLoading(false);
  }, [persona, partyId, isRestricted]);

  useEffect(() => {
    if (persona && partyId) {
      checkFieldPermissions();
    }
  }, [checkFieldPermissions, persona, partyId]);

  const handleContextToggle = (value: boolean) => {
    setIsRestricted(value);
  };

  if (!party || !persona) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '48px', marginBottom: '16px' }}>❌</div>
          <h2 style={{ fontSize: '24px', marginBottom: '8px' }}>Party Not Found</h2>
          <p style={{ color: '#6b7280', marginBottom: '24px' }}>
            This party does not exist or you don't have permission to access it
          </p>
          <button
            onClick={() => router.push(`/dashboard?persona=${personaId}`)}
            style={{
              padding: '12px 24px',
              backgroundColor: '#3b82f6',
              border: 'none',
              borderRadius: '8px',
              color: 'white',
              cursor: 'pointer',
              fontWeight: '600',
            }}
          >
            Back to Dashboard
          </button>
        </div>
      </div>
    );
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
              <button
                onClick={() => router.push(`/dashboard?persona=${personaId}`)}
                style={{
                  padding: '8px 16px',
                  backgroundColor: '#374151',
                  border: 'none',
                  borderRadius: '6px',
                  color: 'white',
                  cursor: 'pointer',
                  fontWeight: '500',
                  marginBottom: '16px',
                }}
              >
                Back to Dashboard
              </button>
              <h1 style={{ margin: 0, fontSize: '24px', fontWeight: '700' }}>{party.name}</h1>
              <p style={{ margin: '8px 0 0 0', color: '#9ca3af' }}>
                Viewing as: <span style={{ color: persona.color, fontWeight: '600' }}>{persona.name}</span>
              </p>
            </div>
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
          {party.confidential && (
            <div
              style={{
                marginTop: '8px',
                padding: '8px 12px',
                backgroundColor: '#fef3c7',
                borderRadius: '6px',
                fontSize: '12px',
                color: '#92400e',
              }}
            >
              This is a confidential party. The is_restricted context is typically set to true for such parties.
            </div>
          )}
        </div>

        {loading ? (
          <div style={{ textAlign: 'center', padding: '48px' }}>
            <div style={{ fontSize: '48px', marginBottom: '16px' }}>⏳</div>
            <p style={{ color: '#6b7280' }}>Checking field permissions with is_restricted={String(isRestricted)}...</p>
          </div>
        ) : (
          <>
            {/* Party Info */}
            <div
              style={{
                backgroundColor: 'white',
                padding: '24px',
                borderRadius: '12px',
                boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
                marginBottom: '24px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', marginBottom: '16px' }}>
                <div
                  style={{
                    width: '64px',
                    height: '64px',
                    borderRadius: '50%',
                    backgroundColor: `${persona.color}20`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginRight: '16px',
                    fontSize: '32px',
                  }}
                >
                  {party.type === 'Individual' ? '👤' : '🏢'}
                </div>
                <div>
                  <h2 style={{ margin: 0, fontSize: '28px', fontWeight: '700' }}>{party.name}</h2>
                  <p style={{ margin: '4px 0 0 0', color: '#6b7280' }}>
                    {party.type}
                    {party.confidential && ' (Confidential)'}
                  </p>
                </div>
              </div>
            </div>

            {/* Field Groups */}
            {PARTY_FIELD_GROUPS.map((group) => {
              const perms = fieldPermissions[group.sensitivity];
              const canRead = perms?.read || false;
              const canWrite = perms?.write || false;

              return (
                <div
                  key={group.id}
                  style={{
                    backgroundColor: 'white',
                    padding: '24px',
                    borderRadius: '12px',
                    boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
                    marginBottom: '24px',
                    opacity: canRead ? 1 : 0.6,
                    border: canRead ? '2px solid transparent' : '2px solid #fca5a5',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      marginBottom: '16px',
                      paddingBottom: '16px',
                      borderBottom: '2px solid #e5e7eb',
                    }}
                  >
                    <h3 style={{ margin: 0, fontSize: '18px', fontWeight: '600' }}>
                      {group.name}
                    </h3>
                    <PermissionIndicator
                      canRead={canRead}
                      canWrite={canWrite}
                      fieldName={group.name}
                    />
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                    {group.fields.map((field) => (
                      <div
                        key={field}
                        style={{
                          padding: '12px',
                          backgroundColor: canRead ? '#f9fafb' : '#fee2e2',
                          borderRadius: '8px',
                          border: `2px solid ${canRead ? '#e5e7eb' : '#fca5a5'}`,
                        }}
                      >
                        <div
                          style={{
                            fontSize: '12px',
                            color: '#6b7280',
                            marginBottom: '4px',
                            fontWeight: '500',
                          }}
                        >
                          {field}
                        </div>
                        <div style={{ fontSize: '14px', fontWeight: '600' }}>
                          {canRead ? (
                            <span>{getSampleFieldValue(field, party.id)}</span>
                          ) : (
                            <span style={{ color: '#ef4444' }}>🔒 Restricted</span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>

                  {!canRead && (
                    <div
                      style={{
                        marginTop: '16px',
                        padding: '12px',
                        backgroundColor: '#fef3c7',
                        borderRadius: '8px',
                        color: '#92400e',
                        fontSize: '14px',
                      }}
                    >
                      You don't have permission to read {group.name.toLowerCase()}.
                      {isRestricted && (
                        <span> Try toggling off "is_restricted" to see if global grants would apply.</span>
                      )}
                    </div>
                  )}
                </div>
              );
            })}

            {/* Permission Summary */}
            <div
              style={{
                backgroundColor: '#dbeafe',
                padding: '24px',
                borderRadius: '12px',
                border: '2px solid #3b82f6',
              }}
            >
              <h3 style={{ fontSize: '18px', fontWeight: '600', marginBottom: '12px', color: '#1e40af' }}>
                Permission Summary
              </h3>
              <ul style={{ margin: 0, paddingLeft: '20px', color: '#1e40af', lineHeight: '1.8' }}>
                <li>
                  <strong>Public Fields:</strong>{' '}
                  {fieldPermissions.public?.read ? '✓ Readable' : '✗ Restricted'}
                  {fieldPermissions.public?.write && ' (Writable)'}
                </li>
                <li>
                  <strong>Standard Fields:</strong>{' '}
                  {fieldPermissions.standard?.read ? '✓ Readable' : '✗ Restricted'}
                  {fieldPermissions.standard?.write && ' (Writable)'}
                </li>
                <li>
                  <strong>Sensitive Fields:</strong>{' '}
                  {fieldPermissions.sensitive?.read ? '✓ Readable' : '✗ Restricted'}
                  {fieldPermissions.sensitive?.write && ' (Writable)'}
                </li>
              </ul>
              <div style={{ marginTop: '12px', paddingTop: '12px', borderTop: '1px solid #93c5fd' }}>
                <strong style={{ fontSize: '12px' }}>Current Context:</strong>
                <code
                  style={{
                    marginLeft: '8px',
                    padding: '2px 6px',
                    backgroundColor: '#1e40af',
                    color: 'white',
                    borderRadius: '4px',
                    fontSize: '11px',
                  }}
                >
                  is_restricted: {String(isRestricted)}
                </code>
              </div>
            </div>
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

// Helper function to generate sample field values
function getSampleFieldValue(field: string, partyId: string): string {
  const party = SAMPLE_PARTIES.find((p) => p.id === partyId);
  const sampleData: Record<string, string> = {
    ID: partyId,
    Name: party?.name || 'Unknown',
    Type: party?.type || 'Business',
    Address: '123 Main Street, City, State 12345',
    Phone: '(555) 123-4567',
    Email: 'contact@example.com',
    'Contact Person': 'John Doe',
    SSN: '***-**-****',
    'Tax ID': '**-*******',
    'Credit Score': '***',
    'Bank Account': '****-****-****-****',
  };

  return sampleData[field] || 'N/A';
}
