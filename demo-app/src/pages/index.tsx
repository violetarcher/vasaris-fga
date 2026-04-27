/**
 * Home Page - Persona Selector
 * Allows switching between demo personas to see different permission views
 */

import React, { useState } from 'react';
import { useRouter } from 'next/router';
import { PERSONAS } from '../lib/fga-client';

export default function Home() {
  const router = useRouter();
  const [selectedPersona, setSelectedPersona] = useState('alice');

  const handlePersonaSelect = (personaId: string) => {
    setSelectedPersona(personaId);
    router.push(`/dashboard?persona=${personaId}`);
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
        <h1 style={{ margin: 0, fontSize: '28px', fontWeight: '700' }}>
          CIS Permissions - OpenFGA Demo
        </h1>
        <p style={{ margin: '8px 0 0 0', color: '#9ca3af' }}>
          Demonstrating RBAC, ReBAC, ABAC, and field-level authorization
        </p>
      </div>

      {/* Main Content */}
      <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '48px 24px' }}>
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

              <p style={{ color: '#6b7280', fontSize: '14px', lineHeight: '1.5' }}>
                {persona.description}
              </p>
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
              <strong>RBAC</strong>: Role-based access (7 representative roles)
            </li>
            <li>
              <strong>ReBAC</strong>: Relationship-based (customer self-access to owned parties)
            </li>
            <li>
              <strong>ABAC</strong>: Attribute-based (confidential party restrictions)
            </li>
            <li>
              <strong>Field-Level</strong>: Sensitivity-based field groups (public, standard, sensitive)
            </li>
            <li>
              <strong>Multi-Role</strong>: Dana demonstrates additive permissions from BIDS + MARKETPLACE
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
}
