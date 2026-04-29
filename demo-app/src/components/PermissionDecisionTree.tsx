/**
 * Permission Decision Tree Component
 * Shows the path that granted a permission, or explains why no path matched
 */

import React from 'react';

interface PermissionDecisionTreeProps {
  user: string;
  relation: string;
  object: string;
  context?: { is_restricted: boolean };
  checkResult?: boolean;
  userRelations?: {
    roles?: string[];
    assignedParties?: string[];
    ownedParties?: string[];
    restrictedAccess?: string[];
  };
}

// Fallback user info for demo personas
const PERSONA_INFO: Record<string, {
  roles: string[];
  assignedParties: string[];
  ownedParties: string[];
  restrictedAccess: string[];
  tempAccess?: string[];
}> = {
  alice: { roles: ['business_getter'], assignedParties: ['acme-corp'], ownedParties: [], restrictedAccess: [] },
  bob: { roles: [], assignedParties: [], ownedParties: ['globex-portal'], restrictedAccess: [] },
  charlie: { roles: ['super_admin'], assignedParties: [], ownedParties: [], restrictedAccess: ['confidential-client'] },
  dana: { roles: ['bids', 'marketplace'], assignedParties: ['tech-startup'], ownedParties: [], restrictedAccess: [] },
  eve: { roles: ['client_services'], assignedParties: [], ownedParties: [], restrictedAccess: [] },
  frank: { roles: [], assignedParties: [], ownedParties: [], restrictedAccess: [], tempAccess: ['tech-startup'] },
};

interface PathStep {
  label: string;
}

export default function PermissionDecisionTree({
  user,
  relation,
  object,
  context,
  checkResult,
  userRelations,
}: PermissionDecisionTreeProps) {
  const objectType = object.split(':')[0];
  const objectId = object.split(':')[1];
  const userName = user.replace('user:', '');
  const isRestricted = context?.is_restricted ?? false;
  const granted = checkResult ?? false;

  // Merge provided userRelations with fallback PERSONA_INFO
  const defaultInfo = PERSONA_INFO[userName] || { roles: [], assignedParties: [], ownedParties: [], restrictedAccess: [] };
  const info = {
    roles: userRelations?.roles?.length ? userRelations.roles : defaultInfo.roles,
    assignedParties: userRelations?.assignedParties?.length ? userRelations.assignedParties : defaultInfo.assignedParties,
    ownedParties: userRelations?.ownedParties?.length ? userRelations.ownedParties : defaultInfo.ownedParties,
    restrictedAccess: userRelations?.restrictedAccess?.length ? userRelations.restrictedAccess : defaultInfo.restrictedAccess,
  };

  const isAssignee = info.assignedParties.includes(objectId);
  const isOwner = info.ownedParties.includes(objectId);
  const hasRestrictedAccess = info.restrictedAccess.includes(objectId);
  const isSuperAdmin = info.roles.includes('super_admin');
  const hasRoles = info.roles.length > 0;

  let path: PathStep[] = [];
  let explanation = '';

  if (granted) {
    // Show the path that granted access
    if (objectType === 'party' || objectType === 'party_public_fields' || objectType === 'party_standard_fields') {
      if (isAssignee) {
        path = [
          { label: `user:${userName}` },
          { label: 'assignee' },
          { label: `party:${objectId}` },
        ];
        if (objectType !== 'party') {
          path.push({ label: 'can_write from party' });
          path.push({ label: object });
        }
        explanation = 'Granted via assignee (direct assignment to party)';
      } else if (isOwner) {
        path = [
          { label: `user:${userName}` },
          { label: 'owner' },
          { label: `party:${objectId}` },
        ];
        if (objectType !== 'party') {
          path.push({ label: 'can_write from party' });
          path.push({ label: object });
        }
        explanation = 'Granted via owner (self-access)';
      } else if (hasRestrictedAccess) {
        const rel = relation.includes('write') ? 'restricted_writer' : 'restricted_reader';
        path = [
          { label: `user:${userName}` },
          { label: rel },
          { label: `party:${objectId}` },
        ];
        if (objectType !== 'party') {
          path.push({ label: `${rel} from party` });
          path.push({ label: object });
        }
        explanation = `Granted via ${rel} (explicit grant on party)`;
      } else if (isSuperAdmin) {
        path = [
          { label: `user:${userName}` },
          { label: 'member' },
          { label: 'role:super_admin' },
          { label: 'writer' },
          { label: `resource_type:${objectType}` },
        ];
        explanation = 'Granted via super_admin role → writer on resource_type';
      } else if (hasRoles) {
        path = [
          { label: `user:${userName}` },
          { label: 'member' },
          { label: `role:${info.roles[0]}` },
          { label: 'reader' },
          { label: `resource_type:${objectType}` },
        ];
        explanation = `Granted via ${info.roles[0]} role → reader on resource_type`;
      } else {
        path = [{ label: `user:${userName}` }, { label: '...' }, { label: object }];
        explanation = 'Permission granted (path details unavailable)';
      }
    } else if (objectType === 'party_sensitive_fields') {
      if (hasRestrictedAccess) {
        const rel = relation.includes('write') ? 'restricted_writer' : 'restricted_reader';
        path = [
          { label: `user:${userName}` },
          { label: rel },
          { label: `party:${objectId}` },
          { label: `${rel} from party` },
          { label: object },
        ];
        explanation = `Granted via ${rel} from party (explicit grant)`;
      } else if (isSuperAdmin) {
        path = [
          { label: `user:${userName}` },
          { label: 'member' },
          { label: 'role:super_admin' },
          { label: 'writer' },
          { label: `resource_type:${objectType}` },
        ];
        explanation = 'Granted via super_admin role → writer on resource_type';
      } else {
        path = [{ label: `user:${userName}` }, { label: '...' }, { label: object }];
        explanation = 'Permission granted (path details unavailable)';
      }
    } else {
      path = [{ label: `user:${userName}` }, { label: '...' }, { label: object }];
      explanation = 'Permission granted';
    }
  } else {
    // Denied - explain what's needed
    if (objectType === 'party_sensitive_fields') {
      explanation = `No matching path. Sensitive fields require: restricted_reader or restricted_writer on party:${objectId}`;
      if (isAssignee) {
        explanation += ` (Note: assignee grants party access but NOT sensitive field access)`;
      }
    } else if (isRestricted) {
      explanation = `No matching path. With is_restricted=true, requires: assignee, owner, or restricted_reader/writer on party:${objectId}`;
    } else {
      explanation = `No matching path found for ${relation} on ${object}`;
    }
  }

  return (
    <div
      style={{
        backgroundColor: '#ffffff',
        border: '1px solid #e5e7eb',
        borderRadius: '8px',
        padding: '16px',
      }}
    >
      {/* Header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: '12px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span style={{ fontSize: '18px' }}>{granted ? '✅' : '❌'}</span>
          <span style={{ fontWeight: '600', fontSize: '14px' }}>
            {relation.replace('can_', '').toUpperCase()} {granted ? 'ALLOWED' : 'DENIED'}
          </span>
        </div>
        {context && (
          <span
            style={{
              fontSize: '11px',
              padding: '2px 8px',
              borderRadius: '4px',
              backgroundColor: context.is_restricted ? '#fef3c7' : '#d1fae5',
              color: context.is_restricted ? '#92400e' : '#065f46',
            }}
          >
            is_restricted: {String(context.is_restricted)}
          </span>
        )}
      </div>

      {/* Path (only shown when granted) */}
      {granted && path.length > 0 && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '4px',
            padding: '12px',
            backgroundColor: '#f0fdf4',
            borderRadius: '6px',
            border: '1px solid #86efac',
            marginBottom: '12px',
          }}
        >
          {path.map((step, i) => (
            <React.Fragment key={i}>
              <span
                style={{
                  padding: '4px 8px',
                  borderRadius: '4px',
                  fontSize: '12px',
                  fontFamily: 'monospace',
                  backgroundColor: '#dcfce7',
                  border: '1px solid #86efac',
                  color: '#166534',
                }}
              >
                {step.label}
              </span>
              {i < path.length - 1 && (
                <span style={{ color: '#22c55e', fontWeight: 'bold' }}>→</span>
              )}
            </React.Fragment>
          ))}
        </div>
      )}

      {/* Explanation */}
      <div
        style={{
          fontSize: '12px',
          color: granted ? '#059669' : '#6b7280',
          padding: granted ? '0' : '12px',
          backgroundColor: granted ? 'transparent' : '#fef2f2',
          borderRadius: granted ? '0' : '6px',
          border: granted ? 'none' : '1px solid #fecaca',
        }}
      >
        {explanation}
      </div>

      {/* Debug info */}
      {userRelations && (
        <div style={{ marginTop: '8px', fontSize: '10px', color: '#9ca3af' }}>
          Detected: roles=[{info.roles.join(', ')}] assigned=[{info.assignedParties.join(', ')}] restricted=[{info.restrictedAccess.join(', ')}]
        </div>
      )}
    </div>
  );
}
