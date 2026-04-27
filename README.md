# CIS Permissions Authorization Model - OpenFGA POC

A proof-of-concept OpenFGA authorization model demonstrating the CIS (Client Information Service) permissions system, which combines RBAC, ReBAC, ABAC, and field-level permissions.

## Quick Start

### Prerequisites

- [FGA CLI](https://github.com/openfga/cli) installed (`brew install fga-cli` or download from releases)
- Auth0 FGA account (free at [dashboard.fga.dev](https://dashboard.fga.dev))
- Node.js 18+ (for demo application)

### 1. Validate Model Locally (No credentials needed)

```bash
cd vasaris-fga

# Validate model syntax
fga model validate --file authorization-model.fga

# Run tests locally
fga model test --tests cis-permissions.fga.yaml
```

Expected output: **26/26 tests passing, 78/78 checks passing** ✅

### 2. Deploy to FGA Store

```bash
# Credentials are already in .env (or copy from .env.example)
# Store ID: 01KQ7PQ067F277AA84FRHJ9HWG

# Option A: Quick deploy (recommended)
./deploy-to-fga.sh

# Option B: Manual deploy (see DEPLOY-GUIDE.md)
export FGA_STORE_ID="01KQ7PQ067F277AA84FRHJ9HWG"
fga model write --store-id "$FGA_STORE_ID" --file authorization-model.fga
fga tuple write --store-id "$FGA_STORE_ID" --file tuples/users.yaml
fga tuple write --store-id "$FGA_STORE_ID" --file tuples/parties.yaml
fga tuple write --store-id "$FGA_STORE_ID" --file tuples/ownership.yaml
fga tuple write --store-id "$FGA_STORE_ID" --file tuples/field-permissions.yaml
```

### 3. Test in Dashboard

1. Go to https://dashboard.fga.dev
2. Select store: `01KQ7PQ067F277AA84FRHJ9HWG`
3. Run the **37 test assertions** from `dashboard-test-assertions.md`

All tests should pass ✅

### 6. Try Sample Checks

```bash
# Can BUSINESS_GETTER Alice read party:acme-corp?
fga query check --store-id $FGA_STORE_ID \
  user:alice@example.com can_read party:acme-corp

# Can Customer Bob read their own party?
fga query check --store-id $FGA_STORE_ID \
  customer:12345 can_read party:12345

# Can BUSINESS_GETTER Alice read sensitive fields?
fga query check --store-id $FGA_STORE_ID \
  user:alice@example.com can_read party_sensitive_fields:acme-corp-sensitive
```

### 7. Run Demo Application

```bash
cd demo-app
npm install
npm run dev
# Open http://localhost:3000
```

---

## Project Structure

```
vasaris-fga/
├── authorization-model.fga          # Main FGA DSL model
├── cis-permissions.fga.yaml         # Comprehensive test suite
│
├── tuples/                          # Tuple data files
│   ├── roles.yaml                   # Role documentation
│   ├── users.yaml                   # 5 demo personas with role assignments
│   ├── parties.yaml                 # 10 sample parties
│   ├── ownership.yaml               # Customer ownership relations
│   └── field-permissions.yaml       # Field-level permission tuples
│
├── docs/                            # Documentation
│   ├── POC-SCOPE.md                 # What's included/excluded in POC
│   ├── model-design-decisions.md    # Architecture rationale
│   └── yaml-to-fga-mapping.md       # YAML → FGA conversion guide
│
├── demo-app/                        # Next.js demo application
│   ├── src/
│   │   ├── pages/                   # Dashboard, party detail
│   │   ├── lib/                     # FGA client wrapper
│   │   └── components/              # Permission indicators, debug panel
│   └── seed-data/                   # Demo data and load script
│
├── README.md                        # This file
└── .env.example                     # FGA credentials template
```

---

## POC Overview

### Scope

This POC demonstrates authorization for:

**7 Representative Roles:**
- `SUPER_ADMIN` - Full access to everything
- `BUSINESS_GETTER` - Read most party data, limited write
- `CUSTOMER` - Self-access only (customer users)
- `BIDS` - Bidding agent read/write
- `MARKETPLACE` - Bidding agent read-only
- `CLIENT_SERVICES` - Client support access
- `SERVICE_READ_WRITE_ALL` - Service account access

**4 Domain Object Types:**
- `party` - Core client entity
- `party_alias` - Client aliases
- `note` - Notes on clients
- `bidding_agent` - Bidding agent information
- `phone` - Phone numbers

**3 Field Sensitivity Levels:**
- Public fields (always readable)
- Standard fields (role-restricted)
- Sensitive fields (highly restricted: SSN, confidential data)

**5 Demo Personas:**
- Alice (BUSINESS_GETTER) - Standard employee
- Bob (CUSTOMER) - Customer who owns party:12345
- Charlie (SUPER_ADMIN) - Full admin
- Dana (BIDS + MARKETPLACE) - Multi-role user
- Eve (CLIENT_SERVICES) - Support representative

### Key Patterns Demonstrated

✅ **RBAC** (Role-Based Access Control)
- Users assigned to roles via tuples
- Roles grant object-level permissions
- Multi-role users get additive permissions

✅ **ReBAC** (Relationship-Based Access Control)
- Customer ownership of parties
- Ownership propagation to child objects (notes, phones)

✅ **ABAC** (Attribute-Based Access Control)
- Confidential parties (restricted access via tuple absence)
- Can be enhanced with CEL conditions in production

✅ **Field-Level Access Control**
- Sensitivity-based field grouping
- Different read/write permissions per field group

✅ **Message Type Inheritance**
- Request types inherit permissions from model types

---

## Common Commands

### Model Management

```bash
# Validate model syntax
fga model validate --file authorization-model.fga

# Write model to store
fga model write --store-id $FGA_STORE_ID --file authorization-model.fga

# Get current model
fga model get --store-id $FGA_STORE_ID
```

### Tuple Management

```bash
# Write tuples from file
fga tuple write --store-id $FGA_STORE_ID --file tuples/users.yaml

# Write individual tuple
fga tuple write --store-id $FGA_STORE_ID \
  user:alice@example.com assignee role:BUSINESS_GETTER

# Read tuples
fga tuple read --store-id $FGA_STORE_ID

# Delete tuple
fga tuple delete --store-id $FGA_STORE_ID \
  user:alice@example.com assignee role:BUSINESS_GETTER
```

### Authorization Checks

```bash
# Check authorization
fga query check --store-id $FGA_STORE_ID \
  user:alice@example.com can_read party:acme-corp

# List objects user can access
fga query list-objects --store-id $FGA_STORE_ID \
  user:alice@example.com can_read party

# List users who can access object
fga query list-users --store-id $FGA_STORE_ID \
  object:party:acme-corp can_read user
```

### Testing

```bash
# Run all tests
fga model test --tests cis-permissions.fga.yaml

# Run tests with verbose output
fga model test --tests cis-permissions.fga.yaml --verbose
```

---

## Demo Application

The demo application (`demo-app/`) showcases FGA authorization in a Next.js web interface.

### Features

- **Persona Selector**: Switch between 5 demo users
- **Dashboard**: Party listing filtered by user permissions
- **Party Detail**: Field visibility based on sensitivity levels
- **FGA Debug Panel**: Live API calls and responses
- **Permission Indicators**: Visual feedback on field access

### Running the Demo

```bash
cd demo-app
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) and select a persona to see how permissions work.

### Demo Scenarios

1. **Alice (BUSINESS_GETTER)**
   - Sees 8 out of 10 parties (2 are confidential)
   - Can read standard fields, sensitive fields are masked

2. **Bob (CUSTOMER)**
   - Sees only party:12345 (their own)
   - Can read and update their own party data
   - Other parties return 404

3. **Charlie (SUPER_ADMIN)**
   - Sees all 10 parties including confidential
   - Can read all fields including sensitive data

4. **Dana (BIDS + MARKETPLACE)**
   - Can access bidding agents
   - Write access from BIDS, read-only from MARKETPLACE
   - Demonstrates additive permissions

5. **Eve (CLIENT_SERVICES)**
   - Can access assigned parties
   - Can add notes and update standard fields

---

## Test Coverage

The test suite (`cis-permissions.fga.yaml`) covers:

- ✅ RBAC: Each of 7 roles has correct permissions
- ✅ ReBAC: Customer self-access to owned parties and related objects
- ✅ ABAC: Confidential party restrictions
- ✅ Field-level: 3 sensitivity levels work correctly for all roles
- ✅ Multi-role: Additive permissions (Dana with BIDS+MARKETPLACE)
- ✅ Message inheritance: Request types inherit from model types
- ✅ Cross-object: Notes/phones inherit party access

Run tests with:
```bash
fga model test --tests cis-permissions.fga.yaml
```

---

## Documentation

### Design Documents

- **[POC-SCOPE.md](docs/POC-SCOPE.md)**: What's included/excluded in the POC, success criteria, production readiness checklist
- **[model-design-decisions.md](docs/model-design-decisions.md)**: Architecture decisions, trade-offs, rationale for key patterns
- **[yaml-to-fga-mapping.md](docs/yaml-to-fga-mapping.md)**: How current YAML permissions map to FGA model

### Key Concepts

**Sensitivity-Based Field Grouping**: Instead of modeling 100+ individual fields, we group them by sensitivity:
- **Public**: Always readable (ID, name)
- **Standard**: Role-restricted (address, phone)
- **Sensitive**: Highly restricted (SSN, confidential data)

**Role Indirection**: Users are assigned to roles, roles are assigned to objects:
```
user:alice → assignee → role:BUSINESS_GETTER
role:BUSINESS_GETTER#assignee → can_read → party:acme-corp
```

**Ownership Propagation**: Customer ownership of a party automatically grants access to child objects:
```
customer:12345 → owner → party:12345
party:12345 → party → note:note-001
note.can_read = owner from party  // Customer inherits access
```

---

## Performance

**Target**: <100ms p95 latency for authorization checks

**Optimization strategies**:
- Relation depth kept ≤ 3 levels
- Role indirection for tuple efficiency
- Field grouping reduces tuple count

**Monitoring**:
```bash
# Test check latency
time fga query check --store-id $FGA_STORE_ID \
  user:alice@example.com can_read party:acme-corp
```

For production, add caching layer (Redis) and batch check APIs.

---

## Migration from YAML System

### Parallel Run Approach

1. **Phase 1**: Deploy FGA alongside existing gRPC interceptor
2. **Phase 2**: Log discrepancies between old and new systems
3. **Phase 3**: Fix FGA model based on discrepancy analysis
4. **Phase 4**: Switch to FGA for authorization decisions
5. **Phase 5**: Remove old YAML-based system

See [yaml-to-fga-mapping.md](docs/yaml-to-fga-mapping.md) for detailed mapping guide.

---

## Production Readiness

### Before Production Deployment

- [ ] Add remaining 34+ roles to model
- [ ] Add remaining 16+ domain object types
- [ ] Replace tuple-based ABAC with CEL conditions
- [ ] Parallel run with existing system (2-4 weeks)
- [ ] Performance testing under production load
- [ ] Security review of model
- [ ] Tuple management automation (YAML → FGA sync)
- [ ] Monitoring and alerting setup
- [ ] Rollback procedures documented

See [POC-SCOPE.md](docs/POC-SCOPE.md) for full production readiness checklist.

---

## Troubleshooting

### "Authorization denied" errors

Check that:
1. User has correct role assignment (`fga tuple read --store-id $FGA_STORE_ID`)
2. Role has access to object (check tuples)
3. Object exists with expected ID

### Tests failing

1. Ensure model is deployed: `fga model get --store-id $FGA_STORE_ID`
2. Ensure tuples are loaded: `fga tuple read --store-id $FGA_STORE_ID`
3. Check test file points to correct model: `model_file: ./authorization-model.fga`

### Performance issues

1. Check relation depth (<3 recommended)
2. Monitor FGA API latency: `time fga query check ...`
3. Consider caching layer for production

---

## Support

- **Issues**: Open an issue in this repository
- **FGA Documentation**: https://openfga.dev
- **FGA CLI**: https://github.com/openfga/cli
- **FGA Community**: https://openfga.dev/community

---

## License

This POC is for internal demonstration purposes.

---

## Next Steps

1. ✅ Review POC implementation
2. ✅ Run tests and validate authorization logic
3. ✅ Demo to stakeholders
4. ⏳ Decide on production rollout
5. ⏳ Plan migration from YAML system
6. ⏳ Implement full model with all roles and types
