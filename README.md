# CIS Permissions Authorization Model - OpenFGA

A scalable OpenFGA authorization model demonstrating the CIS (Client Information Service) permissions system, combining RBAC, ReBAC, ABAC, and field-level permissions.

## Quick Start

### Prerequisites

- [FGA CLI](https://github.com/openfga/cli) installed (`brew install fga-cli`)
- Auth0 FGA account (free at [dashboard.fga.dev](https://dashboard.fga.dev))
- jq (JSON processor): `brew install jq`

### 1. Validate Model Locally

```bash
# Validate model syntax
fga model validate --file authorization-model.fga

# Run tests locally (with embedded tuples)
fga model test --tests tests/tests.yaml
```

Expected output: **12/12 tests passing, 74/74 checks passing** ✅

### 2. Deploy to FGA Store

```bash
# Load credentials
source .env

# Import model and tuples
fga store import \
  --file tests/tests.yaml \
  --store-id "$FGA_STORE_ID" \
  --config /dev/null \
  --api-url "$FGA_API_URL" \
  --client-id "$FGA_CLIENT_ID" \
  --client-secret "$FGA_CLIENT_SECRET" \
  --api-token-issuer "$FGA_API_TOKEN_ISSUER" \
  --api-audience "$FGA_API_AUDIENCE"
```

### 3. Test Live Store

```bash
source .env

# Test against deployed store
fga model test \
  --tests tests/tests-live.yaml \
  --store-id "$FGA_STORE_ID" \
  --model-id "$FGA_MODEL_ID" \
  --config /dev/null \
  --api-url "$FGA_API_URL" \
  --client-id "$FGA_CLIENT_ID" \
  --client-secret "$FGA_CLIENT_SECRET" \
  --api-token-issuer "$FGA_API_TOKEN_ISSUER" \
  --api-audience "$FGA_API_AUDIENCE"
```

### 4. Try Sample Checks

```bash
source .env

# Can Alice (business_getter) read party?
fga query check user:alice can_read party:acme-corp \
  --store-id "$FGA_STORE_ID" \
  --config /dev/null \
  --api-url "$FGA_API_URL" \
  --client-id "$FGA_CLIENT_ID" \
  --client-secret "$FGA_CLIENT_SECRET" \
  --api-token-issuer "$FGA_API_TOKEN_ISSUER" \
  --api-audience "$FGA_API_AUDIENCE"

# Can customer own their party?
fga query check customer:12345 owner party:12345 \
  --store-id "$FGA_STORE_ID" \
  --config /dev/null \
  --api-url "$FGA_API_URL" \
  --client-id "$FGA_CLIENT_ID" \
  --client-secret "$FGA_CLIENT_SECRET" \
  --api-token-issuer "$FGA_API_TOKEN_ISSUER" \
  --api-audience "$FGA_API_AUDIENCE"
```

---

## Project Structure

```
vasaris-fga/
├── authorization-model.fga          # FGA DSL model definition
│
├── data/                            # Data layer
│   ├── tuples.json                  # 56 clean lowercase tuples (source of truth)
│   └── tuples-backup-*.json         # Automatic backups
│
├── tests/                           # Test layer
│   ├── tests.yaml                   # Local tests (embedded tuples)
│   └── tests-live.yaml              # Live store tests (no tuples)
│
├── scripts/                         # Automation layer
│   ├── simple-reset.sh              # Clean slate deployment
│   ├── sync-tuples-to-tests.sh      # Sync JSON → YAML tuples
│   └── sync-tests-to-live.sh        # Generate live test file
│
├── docs/                            # Documentation
│   ├── architecture/
│   │   └── PROJECT-STRUCTURE.md     # Detailed architecture guide
│   ├── CIS-PERMISSIONS-REQUIREMENTS.md
│   ├── CIS-R-RW-ALIGNMENT.md
│   ├── HIERARCHICAL-PERMISSIONS.md
│   ├── IDENTITY-AND-NAMING-CONVENTIONS.md
│   ├── POC-SCOPE.md
│   ├── TEST-COVERAGE-REPORT.md
│   ├── model-design-decisions.md
│   └── yaml-to-fga-mapping.md
│
├── demo-app/                        # Next.js demo (in development)
├── ARCHITECTURE-SUMMARY.md          # High-level architecture
├── MIGRATION-GUIDE.md               # Cleanup procedures
├── QUICK-START.md                   # Quick reference
└── README.md                        # This file
```

---

## POC Overview

### 6 Representative Roles

- `super_admin` - Full access (Vasari's Admin users)
- `business_getter` - Read access (Client Canvas users)
- `bids` - Bidding agent management (Vasari's Admin)
- `marketplace` - Marketplace operations (Vasari's Admin)
- `client_services` - Customer support (Client Canvas users)
- `service_read_write_all` - Service accounts (system)

*Production has 41+ roles total*

### Domain Object Types

- `party` - Core client entity
- `party_alias` - Client aliases
- `note` - Notes on clients
- `bidding_agent` - Bidding agent information
- `phone` - Phone numbers

### Field Sensitivity Levels

- **Public fields** - Always readable
- **Standard fields** - Role-restricted (business_getter+)
- **Sensitive fields** - Highly restricted (super_admin only)

### 5 Demo Personas

- **Alice** (`business_getter`) - Standard employee, read-only
- **Bob** (`customer`) - Customer who owns party:12345
- **Charlie** (`super_admin`) - Full admin access
- **Dana** (`bids` + `marketplace`) - Multi-role user
- **Eve** (`client_services`) - Support representative

### Authorization Patterns Demonstrated

✅ **RBAC** (Role-Based Access Control)
- Users assigned to roles
- Roles grant permissions via userset syntax

✅ **ReBAC** (Relationship-Based Access Control)
- Customer ownership of parties
- Hierarchical permission inheritance (party → notes, phones)

✅ **ABAC** (Attribute-Based Access Control)
- Confidential parties require explicit grants
- Tuple-based implementation (CEL conditions for production)

✅ **Field-Level Access Control**
- Sensitivity-based field grouping
- Different permissions per field group

✅ **Message Type Inheritance**
- Request types derive permissions from model types

---

## Development Workflow

### Edit Tuples

```bash
# 1. Edit JSON data
vim data/tuples.json

# 2. Sync to test file
bash scripts/sync-tuples-to-tests.sh

# 3. Test locally
fga model test --tests tests/tests.yaml

# 4. Deploy to store
source .env
fga store import --file tests/tests.yaml --store-id "$FGA_STORE_ID" \
  --config /dev/null --api-url "$FGA_API_URL" \
  --client-id "$FGA_CLIENT_ID" --client-secret "$FGA_CLIENT_SECRET" \
  --api-token-issuer "$FGA_API_TOKEN_ISSUER" \
  --api-audience "$FGA_API_AUDIENCE"
```

### Update Model

```bash
# 1. Edit model
vim authorization-model.fga

# 2. Validate
fga model validate --file authorization-model.fga

# 3. Test locally
fga model test --tests tests/tests.yaml

# 4. Deploy (uses tests.yaml which includes model)
source .env
fga store import --file tests/tests.yaml --store-id "$FGA_STORE_ID" \
  --config /dev/null --api-url "$FGA_API_URL" \
  --client-id "$FGA_CLIENT_ID" --client-secret "$FGA_CLIENT_SECRET" \
  --api-token-issuer "$FGA_API_TOKEN_ISSUER" \
  --api-audience "$FGA_API_AUDIENCE"
```

### Run Tests

```bash
# Local tests (fast, uses embedded tuples)
fga model test --tests tests/tests.yaml

# Live tests (against deployed store)
source .env
fga model test --tests tests/tests-live.yaml \
  --store-id "$FGA_STORE_ID" \
  --model-id "$FGA_MODEL_ID" \
  --config /dev/null --api-url "$FGA_API_URL" \
  --client-id "$FGA_CLIENT_ID" --client-secret "$FGA_CLIENT_SECRET" \
  --api-token-issuer "$FGA_API_TOKEN_ISSUER" \
  --api-audience "$FGA_API_AUDIENCE"
```

---

## Common Commands

### Model Management

```bash
# Validate model
fga model validate --file authorization-model.fga

# Deploy model + tuples
source .env
fga store import --file tests/tests.yaml --store-id "$FGA_STORE_ID" \
  --config /dev/null --api-url "$FGA_API_URL" \
  --client-id "$FGA_CLIENT_ID" --client-secret "$FGA_CLIENT_SECRET" \
  --api-token-issuer "$FGA_API_TOKEN_ISSUER" \
  --api-audience "$FGA_API_AUDIENCE"

# Get current model ID
source .env
curl -s -X GET "https://api.us1.fga.dev/stores/$FGA_STORE_ID" \
  -H "Authorization: Bearer $(curl -s -X POST https://auth.fga.dev/oauth/token \
    -d client_id=$FGA_CLIENT_ID -d client_secret=$FGA_CLIENT_SECRET \
    -d audience=https://api.us1.fga.dev/ -d grant_type=client_credentials | jq -r .access_token)" \
  | jq -r .authorization_model_id
```

### Tuple Management

```bash
source .env

# Read all tuples
fga tuple read --store-id "$FGA_STORE_ID" \
  --config /dev/null --api-url "$FGA_API_URL" \
  --client-id "$FGA_CLIENT_ID" --client-secret "$FGA_CLIENT_SECRET" \
  --api-token-issuer "$FGA_API_TOKEN_ISSUER" \
  --api-audience "$FGA_API_AUDIENCE" \
  --output-format json

# Count tuples
fga tuple read --store-id "$FGA_STORE_ID" \
  --config /dev/null --api-url "$FGA_API_URL" \
  --client-id "$FGA_CLIENT_ID" --client-secret "$FGA_CLIENT_SECRET" \
  --api-token-issuer "$FGA_API_TOKEN_ISSUER" \
  --api-audience "$FGA_API_AUDIENCE" \
  --output-format json | jq '.tuples | length'

# Export tuples to backup
fga tuple read --store-id "$FGA_STORE_ID" \
  --config /dev/null --api-url "$FGA_API_URL" \
  --client-id "$FGA_CLIENT_ID" --client-secret "$FGA_CLIENT_SECRET" \
  --api-token-issuer "$FGA_API_TOKEN_ISSUER" \
  --api-audience "$FGA_API_AUDIENCE" \
  --output-format json > backup.json
```

### Authorization Checks

```bash
source .env

# Check authorization
fga query check user:alice can_read party:acme-corp \
  --store-id "$FGA_STORE_ID" --config /dev/null \
  --api-url "$FGA_API_URL" --client-id "$FGA_CLIENT_ID" \
  --client-secret "$FGA_CLIENT_SECRET" \
  --api-token-issuer "$FGA_API_TOKEN_ISSUER" \
  --api-audience "$FGA_API_AUDIENCE"

# List objects user can access
fga query list-objects user:alice can_read party \
  --store-id "$FGA_STORE_ID" --config /dev/null \
  --api-url "$FGA_API_URL" --client-id "$FGA_CLIENT_ID" \
  --client-secret "$FGA_CLIENT_SECRET" \
  --api-token-issuer "$FGA_API_TOKEN_ISSUER" \
  --api-audience "$FGA_API_AUDIENCE"
```

---

## Test Coverage

The test suite covers:

- ✅ **RBAC** - All 6 roles have correct permissions
- ✅ **ReBAC** - Customer self-access and hierarchical inheritance
- ✅ **ABAC** - Confidential party restrictions
- ✅ **Field-Level** - 3 sensitivity levels for all roles
- ✅ **Phone Permissions** - Client services write access
- ✅ **Service Accounts** - Full system access
- ✅ **Public/Standard/Sensitive Fields** - Proper access controls
- ✅ **Bidding Agent Access** - Special role permissions
- ✅ **Multi-Role Users** - Additive permissions
- ✅ **Message Inheritance** - Request types derive from models
- ✅ **Negative Tests** - Users cannot exceed permissions

**Results**: 12/12 tests passing, 74/74 checks passing ✅

See [TEST-COVERAGE-REPORT.md](docs/TEST-COVERAGE-REPORT.md) for details.

---

## Architecture

### Scalable Design

This project follows the **Cimpress FGA Store pattern** with clear separation:

**Model Layer**: `authorization-model.fga` - Authorization logic
**Data Layer**: `data/tuples.json` - Relationship data (56 tuples)
**Test Layer**: `tests/tests.yaml` + `tests/tests-live.yaml` - Verification
**Automation**: `scripts/` - Sync and deployment scripts

### Key Principles

1. **No Hard-Coded Tuples** - Data in JSON files, not application code
2. **Hierarchical Permissions** - Child objects inherit from parents (1 tuple each)
3. **Lowercase Conventions** - All role names lowercase (e.g., `role:super_admin`)
4. **Dual Testing** - Local (fast) vs Live (production validation)
5. **Automation** - Scripts keep data and tests synchronized

See [ARCHITECTURE-SUMMARY.md](ARCHITECTURE-SUMMARY.md) for complete overview.

---

## Documentation

### Quick References
- **[QUICK-START.md](QUICK-START.md)** - Common commands and workflows
- **[ARCHITECTURE-SUMMARY.md](ARCHITECTURE-SUMMARY.md)** - High-level architecture
- **[MIGRATION-GUIDE.md](MIGRATION-GUIDE.md)** - Cleanup procedures

### Detailed Guides
- **[docs/architecture/PROJECT-STRUCTURE.md](docs/architecture/PROJECT-STRUCTURE.md)** - Complete architecture (13 KB)
- **[docs/TEST-COVERAGE-REPORT.md](docs/TEST-COVERAGE-REPORT.md)** - Test documentation
- **[docs/CIS-R-RW-ALIGNMENT.md](docs/CIS-R-RW-ALIGNMENT.md)** - Permission naming
- **[docs/HIERARCHICAL-PERMISSIONS.md](docs/HIERARCHICAL-PERMISSIONS.md)** - Inheritance model
- **[docs/IDENTITY-AND-NAMING-CONVENTIONS.md](docs/IDENTITY-AND-NAMING-CONVENTIONS.md)** - Identity design

### Design Documents
- **[docs/CIS-PERMISSIONS-REQUIREMENTS.md](docs/CIS-PERMISSIONS-REQUIREMENTS.md)** - Original requirements
- **[docs/POC-SCOPE.md](docs/POC-SCOPE.md)** - What's included/excluded
- **[docs/model-design-decisions.md](docs/model-design-decisions.md)** - Architecture rationale
- **[docs/yaml-to-fga-mapping.md](docs/yaml-to-fga-mapping.md)** - YAML → FGA mapping

---

## Dashboard

Access your FGA store at:
https://dashboard.fga.dev/stores/01KQ7PQ067F277AA84FRHJ9HWG

- View model visualization
- Browse relationship tuples
- Run authorization checks
- Monitor API usage

---

## Troubleshooting

### Tests Failing

**Check model is deployed:**
```bash
source .env
curl -s -X GET "https://api.us1.fga.dev/stores/$FGA_STORE_ID" \
  -H "Authorization: Bearer $(curl -s -X POST https://auth.fga.dev/oauth/token \
    -d client_id=$FGA_CLIENT_ID -d client_secret=$FGA_CLIENT_SECRET \
    -d audience=https://api.us1.fga.dev/ -d grant_type=client_credentials | jq -r .access_token)"
```

**Check tuples are loaded:**
```bash
source .env
fga tuple read --store-id "$FGA_STORE_ID" --config /dev/null \
  --api-url "$FGA_API_URL" --client-id "$FGA_CLIENT_ID" \
  --client-secret "$FGA_CLIENT_SECRET" --api-token-issuer "$FGA_API_TOKEN_ISSUER" \
  --api-audience "$FGA_API_AUDIENCE" --output-format json | jq '.tuples | length'
```

Expected: 56 tuples

### Authorization Denied

1. Verify user has role assignment
2. Verify role has access to object
3. Check object exists with expected ID
4. Use dashboard to debug relationships

### Script Errors

**Missing jq:**
```bash
brew install jq
```

**Environment not loaded:**
```bash
source .env
echo $FGA_STORE_ID  # Should show store ID
```

---

## Production Readiness

### Before Production

- [ ] Add remaining 35+ roles
- [ ] Add remaining domain object types
- [ ] Replace tuple-based ABAC with CEL conditions
- [ ] Parallel run with existing YAML system (2-4 weeks)
- [ ] Performance testing under production load
- [ ] Security review of model
- [ ] Monitoring and alerting setup
- [ ] Rollback procedures documented

See [docs/POC-SCOPE.md](docs/POC-SCOPE.md) for full checklist.

---

## Support

- **OpenFGA Documentation**: https://openfga.dev
- **FGA CLI**: https://github.com/openfga/cli
- **Community**: https://openfga.dev/community
- **Dashboard**: https://dashboard.fga.dev

---

## Environment

```bash
# Store Configuration
FGA_STORE_ID=01KQ7PQ067F277AA84FRHJ9HWG
FGA_MODEL_ID=01KQ8DGWBVT8H54QWPQ8Y3FAX8
FGA_API_URL=https://api.us1.fga.dev

# Authentication (in .env, not committed)
FGA_CLIENT_ID=<your-client-id>
FGA_CLIENT_SECRET=<your-client-secret>
FGA_API_TOKEN_ISSUER=auth.fga.dev
FGA_API_AUDIENCE=https://api.us1.fga.dev/
```

---

## Next Steps

1. ✅ Review POC implementation
2. ✅ Run tests and validate authorization logic
3. ✅ Architect scalable project structure
4. ⏳ Decide on production rollout
5. ⏳ Plan migration from YAML system
6. ⏳ Implement full model with all roles and types
