/**
 * Party Detail Page
 * Shows party details with field-level visibility based on permissions
 * Enhanced with ABAC context toggle
 */

import React, { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/router';
import { PERSONAS, SAMPLE_PARTIES, PARTY_FIELD_GROUPS } from '../../lib/fga-client';
import { checkPermission, getCheckExplanation, getUserRelations } from '../../lib/fga-api';
import type { FGALog } from '../../types/fga';
import PermissionIndicator from '../../components/PermissionIndicator';
import FGADebugPanel from '../../components/FGADebugPanel';
import ABACContextToggle from '../../components/ABACContextToggle';
import PermissionDecisionTree from '../../components/PermissionDecisionTree';

export default function PartyDetail() {
  const router = useRouter();
  const { id: partyId, persona: personaId, restricted } = router.query;
  const persona = personaId ? PERSONAS[personaId as string] : PERSONAS.alice;
  const party = SAMPLE_PARTIES.find((p) => p.id === partyId);

  const [fieldPermissions, setFieldPermissions] = useState<Record<string, { read: boolean; write: boolean }>>({});
  const [loading, setLoading] = useState(true);
  const [fgaLogs, setFgaLogs] = useState<FGALog[]>([]);
  const [isRestricted, setIsRestricted] = useState(false);
  const [showDecisionTree, setShowDecisionTree] = useState<string | null>(null);
  const [showPartyTree, setShowPartyTree] = useState(false);
  const [partyPermissions, setPartyPermissions] = useState<{ canRead: boolean; canWrite: boolean }>({ canRead: false, canWrite: false });
  const [userRelations, setUserRelations] = useState<{
    roles: string[];
    assignedParties: string[];
    ownedParties: string[];
    restrictedAccess: string[];
  } | null>(null);

  // Initialize isRestricted from URL query or party's confidential status
  useEffect(() => {
    if (restricted === 'true' || party?.confidential) {
      setIsRestricted(true);
    }
  }, [restricted, party?.confidential]);

  // Fetch actual user relations from FGA tuples (refresh when permissions are checked)
  const refreshUserRelations = useCallback(() => {
    if (persona?.userId) {
      getUserRelations(persona.userId).then(setUserRelations);
    }
  }, [persona?.userId]);

  useEffect(() => {
    refreshUserRelations();
  }, [refreshUserRelations]);

  const checkFieldPermissions = useCallback(async () => {
    if (!persona || !partyId) return;

    setLoading(true);
    setFgaLogs([]);
    const permissions: Record<string, { read: boolean; write: boolean }> = {};

    // Include current_time for temporal access checks
    const currentTime = new Date().toISOString();

    // First check party-level permissions
    const partyReadRequest = {
      user: persona.userId,
      relation: 'can_read',
      object: `party:${partyId}`,
      context: { is_restricted: isRestricted, current_time: currentTime },
    };
    const partyWriteRequest = {
      user: persona.userId,
      relation: 'can_write',
      object: `party:${partyId}`,
      context: { is_restricted: isRestricted, current_time: currentTime },
    };

    const partyReadResponse = await checkPermission(partyReadRequest);
    const partyWriteResponse = await checkPermission(partyWriteRequest);

    setPartyPermissions({
      canRead: partyReadResponse.allowed,
      canWrite: partyWriteResponse.allowed,
    });

    // Log party checks
    setFgaLogs((prev) => [
      ...prev,
      {
        timestamp: new Date(),
        type: 'check',
        request: partyReadRequest,
        response: partyReadResponse,
        latency: partyReadResponse.latency || 0,
        explanation: getCheckExplanation(partyReadRequest),
      },
      {
        timestamp: new Date(),
        type: 'check',
        request: partyWriteRequest,
        response: partyWriteResponse,
        latency: partyWriteResponse.latency || 0,
        explanation: getCheckExplanation(partyWriteRequest),
      },
    ]);

    // Check access to each field group
    for (const group of PARTY_FIELD_GROUPS) {
      // Object naming matches store.fga.yaml: party_standard_fields:acme-corp, etc.
      const objectId = `party_${group.sensitivity}_fields:${partyId}`;

      const readRequest = {
        user: persona.userId,
        relation: 'can_read',
        object: objectId,
        context: { is_restricted: isRestricted, current_time: currentTime },
      };

      const writeRequest = {
        user: persona.userId,
        relation: 'can_write',
        object: objectId,
        context: { is_restricted: isRestricted, current_time: currentTime },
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
      refreshUserRelations(); // Also refresh user relations when permissions are checked
    }
  }, [checkFieldPermissions, persona, partyId, refreshUserRelations]);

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
                boxShadow: partyPermissions.canWrite ? '0 4px 12px rgba(16, 185, 129, 0.15)' : '0 2px 4px rgba(0,0,0,0.1)',
                marginBottom: '24px',
                border: `2px solid ${partyPermissions.canWrite ? '#10b981' : 'transparent'}`,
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
                <div style={{ flex: 1 }}>
                  <h2 style={{ margin: 0, fontSize: '28px', fontWeight: '700' }}>{party.name}</h2>
                  <p style={{ margin: '4px 0 0 0', color: '#6b7280' }}>
                    {party.type}
                    {party.confidential && ' (Confidential)'}
                  </p>
                </div>
                {/* Party permission badges */}
                <div style={{ display: 'flex', gap: '8px' }}>
                  <span
                    style={{
                      padding: '6px 12px',
                      backgroundColor: '#dbeafe',
                      color: '#1e40af',
                      borderRadius: '6px',
                      fontSize: '12px',
                      fontWeight: '600',
                    }}
                  >
                    👁️ Read
                  </span>
                  {partyPermissions.canWrite ? (
                    <span
                      style={{
                        padding: '6px 12px',
                        backgroundColor: '#d1fae5',
                        color: '#065f46',
                        borderRadius: '6px',
                        fontSize: '12px',
                        fontWeight: '600',
                      }}
                    >
                      ✏️ Write
                    </span>
                  ) : (
                    <span
                      style={{
                        padding: '6px 12px',
                        backgroundColor: '#f3f4f6',
                        color: '#9ca3af',
                        borderRadius: '6px',
                        fontSize: '12px',
                        fontWeight: '600',
                      }}
                    >
                      🚫 Read-only
                    </span>
                  )}
                </div>
              </div>

              {/* Party Decision Tree Toggle */}
              <div style={{ marginTop: '16px', paddingTop: '16px', borderTop: '1px solid #e5e7eb' }}>
                <button
                  onClick={() => setShowPartyTree(!showPartyTree)}
                  style={{
                    padding: '8px 12px',
                    backgroundColor: showPartyTree ? '#3b82f6' : '#f3f4f6',
                    color: showPartyTree ? '#ffffff' : '#374151',
                    border: 'none',
                    borderRadius: '6px',
                    cursor: 'pointer',
                    fontSize: '12px',
                    fontWeight: '500',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                  }}
                >
                  <span>🌳</span>
                  {showPartyTree ? 'Hide' : 'Show'} Party Permission Decision Tree
                </button>

                {showPartyTree && (
                  <div style={{ marginTop: '16px' }}>
                    <PermissionDecisionTree
                      user={persona.userId}
                      relation={partyPermissions.canWrite ? 'can_write' : 'can_read'}
                      object={`party:${partyId}`}
                      context={{ is_restricted: isRestricted }}
                      checkResult={partyPermissions.canWrite || partyPermissions.canRead}
                      userRelations={userRelations || undefined}
                    />
                  </div>
                )}
              </div>
            </div>

            {/* Field Groups */}
            {PARTY_FIELD_GROUPS.map((group) => {
              const perms = fieldPermissions[group.sensitivity];
              const canRead = perms?.read || false;
              const canWrite = perms?.write || false;

              // Determine border color: green if writable, red if no read, transparent otherwise
              const borderColor = !canRead ? '#fca5a5' : canWrite ? '#10b981' : 'transparent';
              const headerBorderColor = canWrite ? '#10b981' : '#e5e7eb';

              return (
                <div
                  key={group.id}
                  style={{
                    backgroundColor: 'white',
                    padding: '24px',
                    borderRadius: '12px',
                    boxShadow: canWrite ? '0 4px 12px rgba(16, 185, 129, 0.15)' : '0 2px 4px rgba(0,0,0,0.1)',
                    marginBottom: '24px',
                    opacity: canRead ? 1 : 0.6,
                    border: `2px solid ${borderColor}`,
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      marginBottom: '16px',
                      paddingBottom: '16px',
                      borderBottom: `2px solid ${headerBorderColor}`,
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                      <h3 style={{ margin: 0, fontSize: '18px', fontWeight: '600' }}>
                        {group.name}
                      </h3>
                      {canWrite && (
                        <span
                          style={{
                            fontSize: '11px',
                            padding: '4px 8px',
                            backgroundColor: '#d1fae5',
                            color: '#065f46',
                            borderRadius: '4px',
                            fontWeight: '600',
                          }}
                        >
                          ✏️ Editable
                        </span>
                      )}
                    </div>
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
                          backgroundColor: !canRead ? '#fee2e2' : canWrite ? '#ffffff' : '#f9fafb',
                          borderRadius: '8px',
                          border: `2px solid ${!canRead ? '#fca5a5' : canWrite ? '#10b981' : '#e5e7eb'}`,
                          position: 'relative',
                        }}
                      >
                        <div
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            marginBottom: '4px',
                          }}
                        >
                          <span
                            style={{
                              fontSize: '12px',
                              color: '#6b7280',
                              fontWeight: '500',
                            }}
                          >
                            {field}
                          </span>
                          {canWrite && (
                            <span style={{ fontSize: '14px', color: '#10b981' }}>✏️</span>
                          )}
                        </div>
                        {canRead ? (
                          canWrite ? (
                            // Editable field - looks like an input
                            <div
                              style={{
                                padding: '8px 10px',
                                backgroundColor: '#f0fdf4',
                                border: '1px solid #86efac',
                                borderRadius: '4px',
                                fontSize: '14px',
                                fontWeight: '500',
                                cursor: 'text',
                              }}
                            >
                              {getSampleFieldValue(field, party.id)}
                            </div>
                          ) : (
                            // Read-only field
                            <div style={{ fontSize: '14px', fontWeight: '600', color: '#374151' }}>
                              {getSampleFieldValue(field, party.id)}
                            </div>
                          )
                        ) : (
                          <div style={{ fontSize: '14px', fontWeight: '600', color: '#ef4444' }}>
                            🔒 Restricted
                          </div>
                        )}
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

                  {canRead && canWrite && (
                    <div
                      style={{
                        marginTop: '16px',
                        padding: '12px',
                        backgroundColor: '#d1fae5',
                        borderRadius: '8px',
                        color: '#065f46',
                        fontSize: '13px',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px',
                      }}
                    >
                      <span style={{ fontSize: '16px' }}>✏️</span>
                      <span>You have <strong>write access</strong> to these fields. Changes would be saved to the system.</span>
                    </div>
                  )}

                  {canRead && !canWrite && (
                    <div
                      style={{
                        marginTop: '16px',
                        padding: '12px',
                        backgroundColor: '#f3f4f6',
                        borderRadius: '8px',
                        color: '#6b7280',
                        fontSize: '13px',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px',
                      }}
                    >
                      <span style={{ fontSize: '16px' }}>👁️</span>
                      <span>You have <strong>read-only access</strong> to these fields.</span>
                    </div>
                  )}

                  {/* Decision Tree Toggle */}
                  <div style={{ marginTop: '12px' }}>
                    <button
                      onClick={() =>
                        setShowDecisionTree(
                          showDecisionTree === group.sensitivity ? null : group.sensitivity
                        )
                      }
                      style={{
                        padding: '8px 12px',
                        backgroundColor: showDecisionTree === group.sensitivity ? '#3b82f6' : '#f3f4f6',
                        color: showDecisionTree === group.sensitivity ? '#ffffff' : '#374151',
                        border: 'none',
                        borderRadius: '6px',
                        cursor: 'pointer',
                        fontSize: '12px',
                        fontWeight: '500',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px',
                      }}
                    >
                      <span>🌳</span>
                      {showDecisionTree === group.sensitivity ? 'Hide' : 'Show'} Decision Tree
                    </button>
                  </div>

                  {/* Decision Tree */}
                  {showDecisionTree === group.sensitivity && (
                    <div style={{ marginTop: '16px' }}>
                      <PermissionDecisionTree
                        user={persona.userId}
                        relation={canWrite ? 'can_write' : 'can_read'}
                        object={`party_${group.sensitivity}_fields:${partyId}`}
                        context={{ is_restricted: isRestricted }}
                        checkResult={canRead || canWrite}
                        userRelations={userRelations || undefined}
                      />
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
