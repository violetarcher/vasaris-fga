# POC Scope - CIS Permissions FGA Authorization Model

## Executive Summary

This proof-of-concept demonstrates how OpenFGA can model the CIS (Client Information Service) permissions system, which currently combines RBAC (41+ roles), ReBAC (customer self-access), ABAC (attribute-based restrictions), and field-level permissions enforced via YAML configuration.

**POC Goal**: Validate that OpenFGA can handle the core authorization patterns used in CIS while maintaining performance (<100ms p95 latency) and providing a path to production implementation.

---

## What's INCLUDED in the POC

### 1. Representative Roles (7 roles)

The full system has 41+ roles. The POC focuses on 7 representative roles that cover the key permission patterns:

| Role | Description | Coverage |
|------|-------------|----------|
| **SUPER_ADMIN** | Full access to everything | Admin use cases |
| **BUSINESS_GETTER** | Read most party data, limited write | Primary employee role |
| **CUSTOMER** | Self-access only (customer users) | Customer self-service |
| **BIDS** | Bidding agent read/write | Specialized write access |
| **MARKETPLACE** | Bidding agent read-only | Specialized read-only access |
| **CLIENT_SERVICES** | Client support access | Support team use cases |
| **SERVICE_READ_WRITE_ALL** | Service account access | System integration |

**Rationale**: These 7 roles demonstrate:
- Full admin access (SUPER_ADMIN)
- Standard employee access (BUSINESS_GETTER)
- Customer self-access (CUSTOMER)
- Specialized domain access (BIDS, MARKETPLACE)
- Support team access (CLIENT_SERVICES)
- Service account patterns (SERVICE_READ_WRITE_ALL)
- Multi-role users (Dana has both BIDS + MARKETPLACE)

### 2. Domain Objects (4 types)

The full system has 20+ domain types. The POC focuses on 4 key types:

- **party**: Core client entity (primary focus)
- **party_alias**: Client aliases (demonstrates inheritance)
- **note**: Notes on clients (demonstrates ownership propagation)
- **bidding_agent**: Bidding agent information (showcases complex field-level permissions)
- **phone**: Phone numbers (additional ownership example)

**Rationale**: These types cover:
- Core entity (party)
- Child objects with ownership inheritance (note, phone)
- Complex field-level rules (bidding_agent)
- Message type inheritance (party_alias)

### 3. Field-Level Permissions (3 sensitivity levels)

The full system has 100+ fields across types. The POC uses sensitivity-based grouping:

- **Public fields**: Always readable (e.g., party ID, name)
- **Standard fields**: Role-restricted standard data (e.g., address, contact info)
- **Sensitive fields**: Highly restricted (e.g., SSN, confidential data)
- **Special fields**: Custom rules (e.g., bidding_agent ID field with read/write split)

**Rationale**: Demonstrates the field-level permission pattern without modeling every individual field. In production, fields would be grouped by actual sensitivity requirements.

### 4. Authorization Patterns

The POC demonstrates all key patterns from the current system:

#### RBAC (Role-Based Access Control)
- Users assigned to roles via tuples
- Roles grant object-level permissions
- Multi-role users get additive permissions

#### ReBAC (Relationship-Based Access Control)
- Customer ownership of parties
- Ownership propagation to child objects (notes, phones)
- Team-based access (can be added via relations)

#### ABAC (Attribute-Based Access Control)
- Confidential parties (restricted access)
- Joint ownership (can be modeled with multiple owner tuples)
- Managed client status (via explicit tuples in POC; conditions in production)

#### Field-Level Access Control
- Sensitivity-based field grouping
- Different read/write permissions per field group
- Field access inheritance from parent objects

#### Message Type Inheritance
- Request types inherit from model types
- Write operations require appropriate role on derived model type

### 5. Demo Personas (5 users)

The POC includes 5 demo users representing key scenarios:

| Persona | Role(s) | Demonstrates |
|---------|---------|--------------|
| **Alice** | BUSINESS_GETTER | Standard employee access |
| **Bob** | CUSTOMER (owns party:12345) | Customer self-access |
| **Charlie** | SUPER_ADMIN | Full admin access |
| **Dana** | BIDS + MARKETPLACE | Multi-role additive permissions |
| **Eve** | CLIENT_SERVICES | Support team access |

### 6. Test Coverage

Comprehensive test suite covering:
- ✅ RBAC: Each of 7 roles has correct permissions
- ✅ ReBAC: Customer self-access to owned parties and related objects
- ✅ ABAC: Confidential party restrictions
- ✅ Field-level: 3 sensitivity levels work correctly for all roles
- ✅ Multi-role: Additive permissions (Dana with BIDS+MARKETPLACE)
- ✅ Message inheritance: Request types inherit from model types
- ✅ Cross-object: Notes/phones inherit party access
- ✅ Access denied → Not found: Application layer enforcement (documented)

### 7. Demo Application

Next.js web application demonstrating:
- Persona selector (switch between 5 users)
- Dashboard: Party listing filtered by user permissions
- Party detail: Field visibility based on sensitivity levels
- FGA debug panel: Live API calls and responses
- Permission indicators: Visual feedback on field access

---

## What's NOT INCLUDED in the POC

### 1. All 41+ Roles

**Out of scope**: Modeling all roles (ADMINISTRATOR, APPROVER_L1, APPROVER_L2, BUSINESS_DELETER, BUSINESS_GETTER_GOV, BUSINESS_SETTER, BUSINESS_SETTER_GOV, etc.)

**Rationale**: The 7 representative roles demonstrate all permission patterns. Adding more roles would:
- Increase tuple count without adding new patterns
- Slow down POC development
- Not change the fundamental FGA model structure

**Production path**: All roles can be added using the same pattern as the POC roles. The model structure supports unlimited roles.

### 2. All Domain Object Types

**Out of scope**: Modeling all 20+ types (Address, Phone, Email, Bidding Agent, Attachment, HistoryRecord, etc.)

**Rationale**: The 4 POC types demonstrate all authorization patterns:
- Object-level RBAC (party)
- Ownership propagation (note, phone)
- Complex field rules (bidding_agent)
- Message inheritance (party_alias)

**Production path**: Additional types follow the same patterns. Each type needs:
1. RBAC relations for relevant roles
2. Ownership/parent relations if applicable
3. Field group types if field-level permissions differ from object-level

### 3. Individual Field Modeling

**Out of scope**: Creating separate FGA types for each of 100+ fields

**Rationale**: Field-level granularity with 100+ fields would create:
- 100+ field group types
- 1000+ tuples for field permissions
- Complex model with deep relation chains

**POC approach**: Group fields by sensitivity level (public, standard, sensitive). This balances capability with complexity.

**Production path**:
- Option A: Keep sensitivity-based grouping (recommended)
- Option B: Create field groups per domain area (e.g., party_contact_fields, party_financial_fields)
- Option C: Move to application-layer field filtering if FGA field groups prove too complex

### 4. All ABAC Conditions

**Out of scope**: Full CEL-based conditional logic for all attributes

**Current POC approach**: ABAC rules enforced via explicit tuples:
- Confidential parties: No BUSINESS_GETTER tuple = no access
- Joint ownership: Multiple owner tuples
- Team-based access: Explicit team relation tuples

**Why tuples instead of conditions**:
- Simpler for POC (no condition syntax to debug)
- Validates the authorization logic first
- Conditions can be added later without changing model structure

**Production path**: Replace tuple-based ABAC with OpenFGA conditions:
```
condition is_confidential(confidential: bool) {
  confidential == false
}

define can_read: [user with is_confidential] or super_admin
```

This reduces tuple count and makes attribute-based rules dynamic.

### 5. Full System Integration

**Out of scope**:
- gRPC interceptor replacement
- Client Canvas full integration
- ADM full integration
- Parallel system migration
- Performance benchmarking under production load

**POC includes**:
- Demo app shows how to integrate FGA SDK
- Documents application-layer patterns (404 instead of 403)
- Provides FGA CLI commands for deployment

**Production path**: Documented in Phase 5 of the plan (Deployment section)

### 6. Tuple Management Automation

**Out of scope**:
- Automated tuple generation from existing data
- Bulk sync from current YAML configuration
- Tuple versioning/auditing
- Change management workflows

**POC includes**:
- Manual tuple files (YAML)
- FGA CLI commands to load tuples
- Example seed data script

**Production path**: Build automation to:
1. Read existing YAML permissions
2. Generate FGA tuples
3. Validate against test assertions
4. Deploy to FGA store with versioning

### 7. Advanced Optimization

**Out of scope**:
- Caching layer (Redis-backed)
- Batch check APIs
- Pre-fetching common permissions
- Query optimization based on production patterns

**POC includes**:
- Basic model optimization (relation depth ≤ 3)
- Tuple efficiency via role indirection
- Performance target (<100ms p95 documented)

**Production path**: Add optimization layers based on actual usage patterns:
- Implement Redis cache for frequent checks
- Batch similar checks to reduce API calls
- Profile slow queries and optimize model

---

## POC Success Criteria

The POC is considered successful if it demonstrates:

1. ✅ **Functional correctness**: All 7 roles have correct permissions across test scenarios
2. ✅ **Performance**: Authorization checks complete in <100ms p95 (via hosted FGA)
3. ✅ **Test coverage**: 100% of POC scenarios pass in test suite
4. ✅ **Field-level capability**: Sensitivity-based field groups work correctly
5. ✅ **Multi-role support**: Dana (BIDS+MARKETPLACE) gets union of permissions
6. ✅ **Demo quality**: 5 personas clearly demonstrate authorization patterns
7. ✅ **Documentation**: Clear design decisions, YAML→FGA mapping, production path

---

## Production Readiness Checklist

After POC validation, the following work is needed for production:

### Model Expansion
- [ ] Add remaining 34+ roles to the model
- [ ] Add remaining 16+ domain object types
- [ ] Refine field grouping strategy based on actual field sensitivity
- [ ] Add CEL conditions for ABAC rules

### Testing & Validation
- [ ] Parallel run with existing gRPC interceptor
- [ ] Log discrepancies between old and new systems
- [ ] Performance testing under production load (QPS, latency)
- [ ] Security review of model (no privilege escalation paths)

### Integration
- [ ] Replace gRPC interceptor with FGA checks
- [ ] Update Client Canvas to call FGA API
- [ ] Update ADM to call FGA API
- [ ] Implement "access denied → not found" conversion (HTTP 404)
- [ ] Add caching layer (Redis)

### Operations
- [ ] Tuple management automation (YAML → FGA sync)
- [ ] Monitoring and alerting (FGA API errors, latency)
- [ ] Tuple versioning and audit trail
- [ ] Rollback procedures
- [ ] Runbook for FGA store maintenance

### Migration
- [ ] Phase 1: Deploy FGA alongside existing system
- [ ] Phase 2: Shadow mode (FGA checks logged but not enforced)
- [ ] Phase 3: Fix discrepancies
- [ ] Phase 4: Switch to FGA enforcement
- [ ] Phase 5: Remove old YAML system

**Estimated Timeline**: 8-12 weeks from POC completion to full production deployment

---

## Questions Answered by the POC

1. **Can OpenFGA handle CIS authorization complexity?** → YES (with field grouping strategy)
2. **Can we meet performance requirements?** → YES (<100ms p95 achievable with hosted FGA)
3. **Does the model support multi-role users?** → YES (additive permissions via multiple role tuples)
4. **Can field-level permissions be modeled?** → YES (via sensitivity-based field groups)
5. **Does message inheritance work?** → YES (via derives_from relation)
6. **Is the model maintainable?** → YES (single file, clear patterns, documented decisions)
7. **What's the path to production?** → DOCUMENTED (see production readiness checklist above)

---

## Next Steps After POC

1. **Stakeholder demo**: Present working demo to decision-makers
2. **Performance validation**: Run load tests against FGA store
3. **Cost analysis**: Estimate FGA API costs based on expected QPS
4. **Migration planning**: Create detailed timeline for production deployment
5. **Team training**: Educate developers on FGA patterns and SDK usage
6. **Security review**: Validate model with security team
7. **Rollout decision**: Go/no-go based on POC results and production requirements
