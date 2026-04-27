# Model Design Decisions - CIS Permissions FGA Authorization Model

This document explains the key architectural decisions made in the FGA authorization model design.

---

## 1. Single-File Model Structure

**Decision**: Use a single `authorization-model.fga` file instead of modular files.

**Rationale**:
- **POC simplicity**: Easier to understand and review
- **Model size**: ~400 lines is manageable in one file
- **No tooling complexity**: Avoid fga.mod configuration
- **Clear dependencies**: All relations visible in one place

**Trade-offs**:
- ✅ Pros: Simple, clear, easy to review
- ⚠️ Cons: Could become unwieldy if full system (41 roles, 20+ types) is modeled

**Production consideration**: If the model grows beyond 1000 lines, consider splitting into modules:
```
fga.mod:
  schema: '1.2'
  contents:
    - core.fga           # user, role, employee, customer
    - party.fga          # party and related types
    - bidding.fga        # bidding_agent and related
    - messages.fga       # request/response types
```

---

## 2. Sensitivity-Based Field Grouping (Not Individual Fields)

**Decision**: Group fields by sensitivity level (public, standard, sensitive) instead of modeling each field individually.

**Rationale**:
- **Complexity management**: 100+ fields → 3-4 field groups per object type
- **Reduced tuples**: ~10 field group tuples vs. ~100 individual field tuples per party
- **Maintainability**: Changes to field access rules update one field group instead of many individual fields
- **Clear security model**: Sensitivity levels are easier to reason about than individual field rules

**Example mapping**:

Current YAML (100+ individual fields):
```yaml
Party:
  Id: [SUPER_ADMIN, BUSINESS_GETTER, CUSTOMER]
  Name: [SUPER_ADMIN, BUSINESS_GETTER, CUSTOMER]
  Address: [SUPER_ADMIN, BUSINESS_GETTER]
  SSN: [SUPER_ADMIN]
  TaxId: [SUPER_ADMIN]
  CreditScore: [SUPER_ADMIN]
  # ... 95 more fields
```

FGA model (3 field groups):
```
type party
  relations
    define public_fields: [party_public_fields]     # Id, Name
    define standard_fields: [party_standard_fields]  # Address, Phone
    define sensitive_fields: [party_sensitive_fields] # SSN, TaxId, CreditScore
```

**Trade-offs**:
- ✅ Pros: Scalable, maintainable, clear security model
- ⚠️ Cons: Less granular than field-level (all fields in a group have same permissions)

**When to use individual fields**: If specific fields truly need unique permission rules that don't fit any sensitivity group, create a dedicated field type (e.g., `bidding_agent_id_field` in the POC).

---

## 3. Role Assignment via `assignee` Relation

**Decision**: Use `role` as an object type with `assignee` relation instead of direct user→object relations.

**Pattern**:
```
user:alice → assignee → role:BUSINESS_GETTER
role:BUSINESS_GETTER#assignee → can_read → party:acme-corp
```

**Rationale**:
- **Tuple efficiency**: Change role permissions by updating role tuples, not user tuples
- **Role management**: Add/remove users from roles without touching object permissions
- **Multi-role support**: Users can have multiple `assignee` relations to different roles
- **Standard FGA pattern**: Aligns with OpenFGA best practices

**Trade-offs**:
- ✅ Pros: Efficient, flexible, standard pattern
- ⚠️ Cons: Slightly more complex than direct user→object relations (one extra hop)

**Performance impact**: Adds 1 level to relation resolution, but FGA optimizes usersets like `role:BUSINESS_GETTER#assignee`.

---

## 4. Ownership via `customer` Type (Not Direct `user`)

**Decision**: Model customer ownership with a `customer` type that links to `user`, rather than direct `user` ownership.

**Pattern**:
```
user:bob → user → customer:12345
customer:12345 → owner → party:12345
```

**Rationale**:
- **Separation of concerns**: Customer identity separate from user identity
- **Multi-user customers**: A customer (organization) could have multiple users
- **Customer-specific attributes**: Can add customer metadata (organization, subscription level)
- **Matches domain model**: CIS system has distinct User and Customer entities

**Trade-offs**:
- ✅ Pros: Flexible, extensible, matches domain
- ⚠️ Cons: Extra hop for ownership checks

**Alternative considered**: Direct `user` ownership (`user:bob → owner → party:12345`). This is simpler but doesn't allow for multi-user organizations.

---

## 5. ABAC via Tuples (POC) with Conditions Path (Production)

**Decision**: POC uses explicit tuples for attribute-based rules; production will use OpenFGA conditions.

**POC approach** (tuple-based):
```yaml
# Confidential parties: Simply don't add BUSINESS_GETTER tuple
- user: role:SUPER_ADMIN#assignee
  relation: super_admin
  object: party:confidential-client-a

# No BUSINESS_GETTER tuple = no access for that role
```

**Production approach** (condition-based):
```
condition is_confidential(confidential: bool) {
  confidential == false
}

type party
  relations
    define can_read: [user with is_confidential] or super_admin
```

**Rationale for POC approach**:
- **Simplicity**: No condition syntax to learn/debug
- **Validation**: Proves authorization logic before adding conditions
- **Transparency**: Explicit tuples show exactly who has access

**Rationale for production conditions**:
- **Dynamic**: Attribute changes don't require tuple updates
- **Tuple reduction**: Fewer tuples to manage
- **Performance**: Conditions evaluated in FGA engine (no extra API calls)

**Migration path**: Conditions can be added to the model without breaking existing tuples. Gradually replace tuple-based ABAC with conditions as they're tested and validated.

---

## 6. Message Type Inheritance via `derives_from` Relation

**Decision**: Model request/response types that inherit permissions from domain types using a `derives_from` relation.

**Pattern**:
```
type add_party_alias_request
  relations
    define derives_from: [party_alias]
    define can_write: can_write from derives_from

# Tuple establishes the derivation
party_alias:default → derives_from → add_party_alias_request:default
```

**Rationale**:
- **Matches current system**: The `alias.yaml` file maps message types to model types
- **DRY principle**: Permissions defined once on model type, inherited by message types
- **Flexibility**: Can add message-specific restrictions if needed

**Trade-offs**:
- ✅ Pros: Clear inheritance, avoids permission duplication
- ⚠️ Cons: Requires tuple to establish derivation link

**Alternative considered**: Duplicate permissions on message types. This is simpler but violates DRY and makes changes error-prone.

---

## 7. Computed Permissions (Not Direct User Relations)

**Decision**: Use computed permissions like `can_read` and `can_write` instead of direct user→object→permission relations.

**Pattern**:
```
type party
  relations
    define super_admin: [role#assignee]
    define business_getter: [role#assignee]
    define owner: [customer]

    # Computed permission
    define can_read: super_admin or business_getter or owner
    define can_write: super_admin or owner
```

**Rationale**:
- **Clear authorization logic**: Permission rules visible in model
- **Consistency**: All checks use `can_read`, `can_write` (not multiple permission types)
- **Easier to reason about**: One permission definition instead of many direct relations

**Trade-offs**:
- ✅ Pros: Clear, maintainable, consistent
- ⚠️ Cons: Slightly slower than direct relations (FGA evaluates the union)

**Performance impact**: Minimal. FGA optimizes computed relations. For most checks, adds <10ms.

---

## 8. No Direct Employee/Customer Relations on Objects

**Decision**: Don't create direct relations from `employee` or `customer` entities to objects. Instead, link through `user` and `role`.

**Pattern** (what we use):
```
user:alice → assignee → role:BUSINESS_GETTER
role:BUSINESS_GETTER#assignee → can_read → party:acme-corp
```

**Anti-pattern** (what we avoid):
```
employee:alice-employee → can_read → party:acme-corp
```

**Rationale**:
- **Simplicity**: Fewer relations to manage
- **Consistency**: All permissions flow through roles
- **Matches RBAC**: The system is primarily role-based, not employee-based

**When to use employee/customer relations**: If there are employee-specific or customer-specific rules that don't fit roles (e.g., "employee on west coast team can access west coast parties"). The POC doesn't include these, but the types exist for future extension.

---

## 9. Field Groups Reference Parent Object

**Decision**: Field group types have a `parent` relation pointing back to the object they belong to.

**Pattern**:
```
type party_standard_fields
  relations
    define parent: [party]
    define can_read: business_getter from parent or super_admin

# Tuple establishes parent link
party:acme-corp → parent → party_standard_fields:acme-corp-standard
```

**Rationale**:
- **Ownership propagation**: Field access can inherit from parent object permissions
- **Flexibility**: Can add field-specific restrictions (e.g., only super_admin) or inherit (e.g., owner from parent)

**Trade-offs**:
- ✅ Pros: Flexible, supports both inheritance and restrictions
- ⚠️ Cons: Requires parent tuple for each field group

---

## 10. Separate Field Types per Sensitivity Level per Object Type

**Decision**: Each object type has its own set of field group types (e.g., `party_standard_fields`, `bidding_agent_standard_fields`).

**Pattern**:
```
type party_standard_fields
  relations
    define parent: [party]
    # party-specific rules

type bidding_agent_standard_fields
  relations
    define parent: [bidding_agent]
    # bidding_agent-specific rules
```

**Alternative considered**: Shared field types (e.g., `standard_fields` used by all objects).

**Rationale**:
- **Flexibility**: Different object types can have different rules for "standard" fields
- **Type safety**: Can't accidentally assign wrong field group to wrong object
- **Clear ownership**: Each field group type belongs to one object type

**Trade-offs**:
- ✅ Pros: Flexible, type-safe, clear
- ⚠️ Cons: More type definitions (12 field group types for 4 object types)

**Production consideration**: If all object types have identical field-level rules, could use shared field types. The POC uses separate types because bidding_agent has different rules (BIDS/MARKETPLACE roles).

---

## 11. Public Fields Always Readable

**Decision**: Public field groups always allow read access if parent object is readable.

**Pattern**:
```
type party_public_fields
  relations
    define parent: [party]
    define can_read: can_read from parent  # Inherit parent's can_read
```

**Rationale**:
- **Least surprise**: If you can access a party, you can see its ID and name
- **Simplicity**: No need to check field-level permissions for public fields
- **Matches current system**: Public fields (ID, name) are always included

**Trade-offs**:
- ✅ Pros: Simple, intuitive
- ⚠️ Cons: Can't restrict public fields even for confidential parties

**If you need field restrictions**: Use standard or sensitive field groups instead.

---

## 12. Cross-Object Ownership Propagation via `from` Keyword

**Decision**: Child objects (notes, phones) inherit ownership from parent objects (parties) using FGA's `from` keyword.

**Pattern**:
```
type note
  relations
    define party: [party]
    define can_read: super_admin or business_getter or owner from party
```

**Rationale**:
- **Automatic propagation**: Customer ownership of a party automatically grants access to its notes
- **DRY principle**: Don't need separate ownership tuples for every child object
- **Matches domain model**: Notes "belong to" parties

**Trade-offs**:
- ✅ Pros: Automatic, efficient, matches domain
- ⚠️ Cons: All child objects get same ownership rules as parent

**When to use direct ownership**: If child objects have different ownership rules (e.g., some notes are private even from party owner), add direct owner relations.

---

## 13. Relation Depth Kept ≤ 3 Levels

**Decision**: Design model to keep relation depth at most 3 levels for any authorization check.

**Example depth analysis**:
```
customer:12345 can_read note:note-001
→ customer:12345 → owner → party:12345 (1)
→ party:12345 → party → note:note-001 (2)
→ note → can_read definition → owner from party (3)
Total: 3 levels
```

**Rationale**:
- **Performance**: FGA query performance degrades with deep relation chains
- **Target**: <100ms p95 latency achievable with ≤3 levels
- **Reasoning**: Easier to understand authorization rules with shallow depth

**Trade-offs**:
- ✅ Pros: Fast, maintainable
- ⚠️ Cons: Sometimes requires denormalization (e.g., duplicate permissions)

**Monitoring**: If production queries exceed 100ms p95, profile relation depth and optimize.

---

## 14. No Explicit Deny Relations

**Decision**: The model uses positive authorization only (no explicit "deny" relations).

**Pattern** (what we use):
```
# User has access if ANY of these is true
define can_read: super_admin or business_getter or owner

# User has NO access if NONE of these is true
```

**Anti-pattern** (what we avoid):
```
define denied: [user]  # Explicit deny list
define can_read: (super_admin or business_getter) but not denied
```

**Rationale**:
- **Simplicity**: Positive-only authorization is easier to reason about
- **Standard FGA pattern**: OpenFGA is designed for positive authorization
- **No deny conflicts**: Avoid "deny vs. allow" precedence issues

**When explicit deny is needed**: If the system requires blacklists (e.g., suspended users), add a separate check before the FGA check:
```javascript
if (user.isSuspended) {
  return { allowed: false };
}
const fgaResult = await fgaClient.check(...);
```

---

## 15. Application-Layer Enforcement of "Access Denied → Not Found"

**Decision**: FGA returns boolean authorization results; application converts `false` → HTTP 404 (not 403).

**Pattern**:
```javascript
const { allowed } = await fgaClient.check({
  user: `user:${userId}`,
  relation: 'can_read',
  object: `party:${partyId}`
});

if (!allowed) {
  // Return 404, not 403, to hide existence of confidential parties
  return res.status(404).json({ error: 'Party not found' });
}
```

**Rationale**:
- **Security**: Don't reveal existence of confidential parties
- **Separation of concerns**: FGA does authorization, app does response formatting
- **Flexibility**: App can choose 403 vs. 404 based on context

**Trade-offs**:
- ✅ Pros: Flexible, secure
- ⚠️ Cons: Developers must remember to convert response codes

**Production**: Document this pattern in integration guides and add linter rules to catch 403 responses.

---

## 16. POC Uses Hosted Auth0 FGA (Not Self-Hosted OpenFGA)

**Decision**: Use Auth0 FGA hosted service (dashboard.fga.dev) for the POC.

**Rationale**:
- **No infrastructure**: No need to deploy/manage OpenFGA servers
- **Fast setup**: Create store in minutes
- **Production-ready**: Auth0 FGA has SLA, monitoring, backups
- **Cost-effective for POC**: Free tier sufficient for POC testing

**Trade-offs**:
- ✅ Pros: Fast, production-ready, no infrastructure
- ⚠️ Cons: Vendor lock-in, potential costs at scale

**Production consideration**: Evaluate costs based on expected QPS. If Auth0 FGA is too expensive, can migrate to self-hosted OpenFGA (same API).

---

## Summary: Key Design Principles

1. **Simplicity first**: Single file, sensitivity-based field grouping, positive authorization
2. **Standard FGA patterns**: Role indirection, computed permissions, ownership propagation
3. **Performance-conscious**: ≤3 relation depth, tuple efficiency, <100ms target
4. **POC-appropriate**: Tuple-based ABAC (simpler), 7 representative roles, 4 domain types
5. **Production path**: Clear migration to conditions, full role set, additional types
6. **Security-aware**: No existence leaks (404 not 403), confidential party handling
7. **Maintainable**: Clear model structure, documented decisions, comprehensive tests

These decisions balance POC simplicity with production readiness, demonstrating that OpenFGA can handle CIS authorization complexity while maintaining performance and maintainability.
