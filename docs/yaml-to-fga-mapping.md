# YAML to FGA Mapping - CIS Permissions System

This document explains how the current YAML-based permission system maps to the OpenFGA authorization model.

---

## Overview

The current CIS permissions system uses YAML files to define:
1. **default_permissions.yaml**: Field-level permissions with role-based cascading rules
2. **self.yaml**: Customer self-access rules (ReBAC)
3. **alias.yaml**: Message type inheritance from model types

The FGA model replicates this logic using:
- **Types and relations**: Object types with role-based and ownership relations
- **Computed permissions**: Union of role permissions and ownership
- **Field groups**: Sensitivity-based field access control
- **Tuples**: Runtime permission assignments

---

## 1. default_permissions.yaml → FGA Types + Relations

### Current YAML Pattern

```yaml
# Global defaults
default:
  SUPER_ADMIN: rw
  BUSINESS_GETTER: r

# Type-specific overrides
Party:
  default:
    SUPER_ADMIN: rw
    BUSINESS_GETTER: r
    CUSTOMER: r  # Can read own party

  # Field-level overrides
  Id:
    SUPER_ADMIN: rw
    BUSINESS_GETTER: r
    CUSTOMER: r

  Name:
    SUPER_ADMIN: rw
    BUSINESS_GETTER: r
    CUSTOMER: r

  Address:
    SUPER_ADMIN: rw
    BUSINESS_GETTER: r
    CUSTOMER: ""  # Cannot read address

  SSN:
    SUPER_ADMIN: rw
    BUSINESS_GETTER: ""
    CUSTOMER: ""

BiddingAgent:
  default:
    SUPER_ADMIN: rw
    BIDS: r

  Id:
    SUPER_ADMIN: rw
    BIDS: rw
    MARKETPLACE: r
```

### FGA Mapping

```
# Party type with role-based relations
type party
  relations
    # RBAC relations (one per role)
    define super_admin: [role#assignee]
    define business_getter: [role#assignee]

    # ReBAC relations (ownership)
    define owner: [customer]

    # Field-level access via field groups
    define public_fields: [party_public_fields]      # Id, Name
    define standard_fields: [party_standard_fields]   # Address
    define sensitive_fields: [party_sensitive_fields] # SSN

    # Computed permissions
    define can_read: super_admin or business_getter or owner
    define can_write: super_admin or owner

# Field group types for sensitivity-based grouping
type party_public_fields
  relations
    define parent: [party]
    define can_read: can_read from parent  # Anyone who can read party

type party_standard_fields
  relations
    define parent: [party]
    define super_admin: [role#assignee]
    define business_getter: [role#assignee]

    define can_read: super_admin or business_getter or owner from parent
    define can_write: super_admin or owner from parent

type party_sensitive_fields
  relations
    define parent: [party]
    define super_admin: [role#assignee]

    define can_read: super_admin
    define can_write: super_admin

# Bidding agent type with custom field rules
type bidding_agent
  relations
    define super_admin: [role#assignee]
    define bids: [role#assignee]
    define marketplace: [role#assignee]

    define id_field: [bidding_agent_id_field]

    define can_read: super_admin or bids or marketplace
    define can_write: super_admin or bids

type bidding_agent_id_field
  relations
    define parent: [bidding_agent]
    define super_admin: [role#assignee]
    define bids: [role#assignee]
    define marketplace: [role#assignee]

    # Special rule: BIDS can write, MARKETPLACE can only read
    define can_read: super_admin or bids or marketplace
    define can_write: super_admin or bids
```

### Tuples to Establish Permissions

```yaml
# Role assignments (users → roles)
- user: user:alice@example.com
  relation: assignee
  object: role:BUSINESS_GETTER

- user: user:charlie@example.com
  relation: assignee
  object: role:SUPER_ADMIN

# Object-level role permissions (roles → objects)
- user: role:BUSINESS_GETTER#assignee
  relation: business_getter
  object: party:acme-corp

- user: role:SUPER_ADMIN#assignee
  relation: super_admin
  object: party:acme-corp

# Field group parent relations
- user: party:acme-corp
  relation: parent
  object: party_public_fields:acme-corp-public

- user: party:acme-corp
  relation: parent
  object: party_standard_fields:acme-corp-standard

- user: party:acme-corp
  relation: parent
  object: party_sensitive_fields:acme-corp-sensitive

# Field group role permissions
- user: role:BUSINESS_GETTER#assignee
  relation: business_getter
  object: party_standard_fields:acme-corp-standard

- user: role:SUPER_ADMIN#assignee
  relation: super_admin
  object: party_standard_fields:acme-corp-standard

- user: role:SUPER_ADMIN#assignee
  relation: super_admin
  object: party_sensitive_fields:acme-corp-sensitive
```

### Authorization Checks

**YAML check**: "Can BUSINESS_GETTER alice read Party.Address?"
```yaml
# Lookup: Party.Address → BUSINESS_GETTER: r → YES
```

**FGA check**:
```javascript
const { allowed } = await fgaClient.check({
  user: 'user:alice@example.com',
  relation: 'can_read',
  object: 'party_standard_fields:acme-corp-standard'
});
// Returns: true (via business_getter relation)
```

**YAML check**: "Can BUSINESS_GETTER alice read Party.SSN?"
```yaml
# Lookup: Party.SSN → BUSINESS_GETTER: "" → NO
```

**FGA check**:
```javascript
const { allowed } = await fgaClient.check({
  user: 'user:alice@example.com',
  relation: 'can_read',
  object: 'party_sensitive_fields:acme-corp-sensitive'
});
// Returns: false (no business_getter relation on sensitive fields)
```

---

## 2. self.yaml → FGA Ownership Relations

### Current YAML Pattern

```yaml
# Customer self-access rules
Party:
  - relation: self
    roles: [CUSTOMER]
    permissions: rw

Note:
  - relation: via_party
    roles: [CUSTOMER]
    permissions: rw

Phone:
  - relation: via_party
    roles: [CUSTOMER]
    permissions: rw
```

**Meaning**: A customer user can read/write their own party and any notes/phones owned by that party.

### FGA Mapping

```
type customer
  relations
    define user: [user]
    define party: [party]

type party
  relations
    define owner: [customer]
    define can_read: super_admin or business_getter or owner
    define can_write: super_admin or owner

type note
  relations
    define party: [party]  # The party this note belongs to
    define can_read: super_admin or business_getter or owner from party
    define can_write: super_admin or owner from party

type phone
  relations
    define party: [party]
    define can_read: super_admin or business_getter or owner from party
    define can_write: super_admin or owner from party
```

### Tuples to Establish Ownership

```yaml
# Bob (user) is customer:12345
- user: user:bob@example.com
  relation: user
  object: customer:12345

# customer:12345 owns party:12345
- user: customer:12345
  relation: owner
  object: party:12345

# note:note-001 belongs to party:12345
- user: party:12345
  relation: party
  object: note:note-001-party-12345

# phone:phone-001 belongs to party:12345
- user: party:12345
  relation: party
  object: phone:phone-001-party-12345
```

### Authorization Checks

**YAML check**: "Can CUSTOMER bob read their own Party?"
```yaml
# Lookup: Party self relation → CUSTOMER: rw → YES
```

**FGA check**:
```javascript
const { allowed } = await fgaClient.check({
  user: 'customer:12345',
  relation: 'can_read',
  object: 'party:12345'
});
// Returns: true (via owner relation)
```

**YAML check**: "Can CUSTOMER bob read note owned by their party?"
```yaml
# Lookup: Note via_party relation → CUSTOMER: rw → YES
```

**FGA check**:
```javascript
const { allowed } = await fgaClient.check({
  user: 'customer:12345',
  relation: 'can_read',
  object: 'note:note-001-party-12345'
});
// Returns: true (via "owner from party" relation)
// Resolution path:
// 1. customer:12345 → owner → party:12345
// 2. party:12345 → party → note:note-001-party-12345
// 3. note.can_read includes "owner from party"
```

**YAML check**: "Can CUSTOMER bob read a note from another party?"
```yaml
# Lookup: Note via_party relation → different party → NO
```

**FGA check**:
```javascript
const { allowed } = await fgaClient.check({
  user: 'customer:12345',
  relation: 'can_read',
  object: 'note:note-001-acme-corp'
});
// Returns: false (party:acme-corp is not owned by customer:12345)
```

---

## 3. alias.yaml → FGA Message Type Inheritance

### Current YAML Pattern

```yaml
# Message types inherit from model types
AddPartyAliasRequest:
  derives_from: PartyAlias
  # Inherits all permissions from PartyAlias

GetPartyRequest:
  derives_from: Party
  # Inherits all permissions from Party
```

**Meaning**: When checking if a user can write an `AddPartyAliasRequest`, look up permissions for `PartyAlias`.

### FGA Mapping

```
type party_alias
  relations
    define super_admin: [role#assignee]
    define business_getter: [role#assignee]

    define can_read: super_admin or business_getter
    define can_write: super_admin or business_getter

type add_party_alias_request
  relations
    define derives_from: [party_alias]
    define can_write: can_write from derives_from

type party
  relations
    # ... (party relations as before)

type get_party_request
  relations
    define derives_from: [party]
    define can_read: can_read from derives_from
```

### Tuples to Establish Derivation

```yaml
# Establish that add_party_alias_request derives from party_alias
- user: party_alias:default
  relation: derives_from
  object: add_party_alias_request:default

# Establish that get_party_request derives from party
- user: party:default
  relation: derives_from
  object: get_party_request:default
```

### Authorization Checks

**YAML check**: "Can BUSINESS_GETTER alice write AddPartyAliasRequest?"
```yaml
# Lookup: AddPartyAliasRequest → derives_from: PartyAlias
# Lookup: PartyAlias → BUSINESS_GETTER: rw → YES
```

**FGA check**:
```javascript
const { allowed } = await fgaClient.check({
  user: 'user:alice@example.com',
  relation: 'can_write',
  object: 'add_party_alias_request:default'
});
// Returns: true
// Resolution path:
// 1. add_party_alias_request.can_write = can_write from derives_from
// 2. derives_from links to party_alias:default
// 3. party_alias.can_write includes business_getter
// 4. user:alice is assignee of role:BUSINESS_GETTER
```

---

## 4. Confidential Parties (ABAC Pattern)

### Current YAML Pattern

Confidential parties are likely handled via:
```yaml
Party:
  confidential_attribute: true
  # BUSINESS_GETTER cannot access if confidential
```

Or via exclusion lists in the code.

### FGA Mapping (POC: Tuple-Based)

```yaml
# Confidential party: Don't add BUSINESS_GETTER relation
- user: role:SUPER_ADMIN#assignee
  relation: super_admin
  object: party:confidential-client-a

# Note: No BUSINESS_GETTER relation = no access for that role
```

**Check**:
```javascript
const { allowed } = await fgaClient.check({
  user: 'user:alice@example.com',  // BUSINESS_GETTER role
  relation: 'can_read',
  object: 'party:confidential-client-a'
});
// Returns: false (no business_getter relation)
```

### FGA Mapping (Production: Condition-Based)

```
condition is_confidential(confidential: bool) {
  confidential == false
}

type party
  relations
    define super_admin: [role#assignee]
    define business_getter: [role#assignee, user with is_confidential]

    define can_read: super_admin or business_getter
```

**Check with context**:
```javascript
const { allowed } = await fgaClient.check({
  user: 'user:alice@example.com',
  relation: 'can_read',
  object: 'party:confidential-client-a',
  context: {
    confidential: true  // Party attribute
  }
});
// Returns: false (condition fails: confidential == true)
```

**Benefit**: No need to manage tuples for confidential parties. The attribute is passed in the check context.

---

## 5. Multi-Role Users (Additive Permissions)

### Current YAML Behavior

In the current system, if a user has multiple roles, they get the union of all permissions:
```
User: Dana
Roles: [BIDS, MARKETPLACE]

BiddingAgent.Id:
  BIDS: rw
  MARKETPLACE: r

Result: Dana can read AND write (rw from BIDS + r from MARKETPLACE = rw)
```

### FGA Mapping

```yaml
# Dana is assigned to multiple roles
- user: user:dana@example.com
  relation: assignee
  object: role:BIDS

- user: user:dana@example.com
  relation: assignee
  object: role:MARKETPLACE

# Both roles have access to the bidding agent ID field
- user: role:BIDS#assignee
  relation: bids
  object: bidding_agent_id_field:agent-001-id

- user: role:MARKETPLACE#assignee
  relation: marketplace
  object: bidding_agent_id_field:agent-001-id
```

**FGA model**:
```
type bidding_agent_id_field
  relations
    define bids: [role#assignee]
    define marketplace: [role#assignee]

    define can_read: bids or marketplace
    define can_write: bids  # Only BIDS can write
```

**Check**:
```javascript
// Dana can read (via either BIDS or MARKETPLACE)
const { allowed: canRead } = await fgaClient.check({
  user: 'user:dana@example.com',
  relation: 'can_read',
  object: 'bidding_agent_id_field:agent-001-id'
});
// Returns: true (via BIDS relation OR MARKETPLACE relation)

// Dana can write (via BIDS)
const { allowed: canWrite } = await fgaClient.check({
  user: 'user:dana@example.com',
  relation: 'can_write',
  object: 'bidding_agent_id_field:agent-001-id'
});
// Returns: true (via BIDS relation)
```

**Behavior**: FGA naturally handles additive permissions. Multiple role assignments give the union of all permissions.

---

## 6. Cascade Rules (Global → Type → Field)

### Current YAML Pattern

```yaml
# Global default
default:
  SUPER_ADMIN: rw
  BUSINESS_GETTER: r

# Type override
Party:
  default:
    SUPER_ADMIN: rw
    BUSINESS_GETTER: r
    CUSTOMER: r  # Added for Party

  # Field override
  SSN:
    SUPER_ADMIN: rw
    BUSINESS_GETTER: ""  # Removed for SSN
    CUSTOMER: ""
```

**Resolution order**:
1. Check field-level rule
2. If not found, check type-level default
3. If not found, check global default

### FGA Mapping

FGA doesn't have "cascade" rules in the same way. Instead, permissions are explicit at each level:

```
# Object-level permissions
type party
  relations
    define can_read: super_admin or business_getter or customer

# Field-level permissions (override)
type party_sensitive_fields
  relations
    define can_read: super_admin  # Only super_admin, not business_getter
```

**Difference**: FGA requires explicit permission definitions at each level. There's no automatic inheritance from "global defaults."

**Workaround**: Use computed relations and field group types to simulate cascading:

```
type party_standard_fields
  relations
    define parent: [party]
    # Inherit from parent by default
    define can_read: can_read from parent

type party_sensitive_fields
  relations
    define parent: [party]
    # Override: Don't inherit, specify explicit roles
    define can_read: super_admin
```

**Trade-off**:
- ✅ Explicit permissions are clearer (no hidden cascade logic)
- ⚠️ More verbose (must define permissions at each level)

---

## 7. Empty String ("") → No Permission

### Current YAML Pattern

```yaml
Party:
  SSN:
    BUSINESS_GETTER: ""  # Empty string = no permission
```

### FGA Mapping

In FGA, absence of a relation = no permission. No need for explicit "no permission" markers.

```
type party_sensitive_fields
  relations
    define super_admin: [role#assignee]
    # Note: No business_getter relation = no access

    define can_read: super_admin
```

**Tuple**:
```yaml
# Only SUPER_ADMIN relation is added
- user: role:SUPER_ADMIN#assignee
  relation: super_admin
  object: party_sensitive_fields:acme-corp-sensitive

# No tuple for BUSINESS_GETTER = no access
```

**Check**:
```javascript
const { allowed } = await fgaClient.check({
  user: 'user:alice@example.com',  // BUSINESS_GETTER
  relation: 'can_read',
  object: 'party_sensitive_fields:acme-corp-sensitive'
});
// Returns: false (no relation found)
```

---

## Summary Mapping Table

| YAML Concept | FGA Equivalent | Notes |
|--------------|----------------|-------|
| Role: rw | `define can_read`, `define can_write` | Split into separate permissions |
| Global default | Computed relations on types | No automatic cascade; explicit per type |
| Type default | Relations on object type | E.g., `define business_getter: [role#assignee]` |
| Field-level rule | Field group types + relations | E.g., `party_sensitive_fields` type |
| self relation | `owner` relation + `from` keyword | Customer ownership propagation |
| via_party relation | `party` relation + `owner from party` | Child object ownership inheritance |
| derives_from (alias.yaml) | `derives_from` relation + tuples | Message type inheritance |
| Confidential attribute | Tuple absence (POC) or conditions (production) | Attribute-based access control |
| Multiple roles | Multiple `assignee` tuples | Additive permissions via union |
| Empty string ("") | Absence of relation | No permission = no tuple |

---

## Key Differences: YAML vs. FGA

### 1. Explicit vs. Implicit

**YAML**: Cascade rules (global → type → field) with implicit inheritance
**FGA**: Explicit relations at each level; use `from` keyword for inheritance

### 2. Centralized vs. Distributed

**YAML**: All permissions in one file
**FGA**: Model in .fga file, tuples distributed across YAML files or API calls

### 3. Static vs. Dynamic

**YAML**: Permissions loaded at startup, cached in memory
**FGA**: Permissions checked via API at runtime, can change dynamically

### 4. Negative Permissions

**YAML**: Empty string ("") explicitly denies access
**FGA**: Absence of relation = no access (no explicit deny needed)

### 5. Conditions

**YAML**: Likely implemented in code (e.g., `if party.confidential ...`)
**FGA**: Native support via CEL expressions in conditions

---

## Migration Strategy

### Phase 1: Parallel Run (Validation)

Run both YAML and FGA systems in parallel:
1. YAML system makes authorization decision (enforced)
2. FGA system makes authorization decision (logged)
3. Compare results; log discrepancies

### Phase 2: Discrepancy Analysis

For each discrepancy:
1. Determine which system is correct
2. Update FGA model or tuples to match
3. Re-run parallel tests

### Phase 3: Cutover

When discrepancies are <0.1%:
1. Switch to FGA enforcement
2. Keep YAML system as fallback
3. Monitor for issues

### Phase 4: Cleanup

After stable period (2-4 weeks):
1. Remove YAML system
2. Remove parallel-run logging
3. Decommission old authorization code

---

## Validation Checklist

To ensure YAML→FGA mapping is correct:

- [ ] All roles from YAML appear in FGA model
- [ ] All object types from YAML have corresponding FGA types
- [ ] Field-level permissions match for critical fields (SSN, confidential data)
- [ ] Customer self-access works for all owned objects
- [ ] Message type inheritance works for all request types
- [ ] Confidential party access restrictions match
- [ ] Multi-role users get correct additive permissions
- [ ] Parallel run shows <0.1% discrepancies
- [ ] Performance meets requirements (<100ms p95)

---

## Example: Full Authorization Flow

### YAML System

**User**: Alice (BUSINESS_GETTER)
**Action**: Read Party.Address for party:acme-corp

**Resolution**:
1. Load YAML permissions
2. Lookup: `Party.Address` → `BUSINESS_GETTER: r` → YES
3. Return data

### FGA System

**User**: Alice (BUSINESS_GETTER)
**Action**: Read Party.Address for party:acme-corp

**Resolution**:
1. Application calls FGA API:
   ```javascript
   const { allowed } = await fgaClient.check({
     user: 'user:alice@example.com',
     relation: 'can_read',
     object: 'party_standard_fields:acme-corp-standard'
   });
   ```

2. FGA evaluates:
   - `party_standard_fields.can_read = super_admin or business_getter or owner from parent`
   - Check: Is `user:alice` a `business_getter`?
   - Traverse: `user:alice` → `assignee` → `role:BUSINESS_GETTER`
   - Check: Is `role:BUSINESS_GETTER#assignee` a `business_getter` on the object?
   - Tuple: `role:BUSINESS_GETTER#assignee` → `business_getter` → `party_standard_fields:acme-corp-standard`
   - Result: YES

3. Return allowed: true

**Performance**: ~30-50ms for this check (typical for hosted FGA)

---

This mapping ensures that the FGA model replicates all authorization logic from the YAML system while providing a path to more dynamic, scalable, and maintainable authorization.
