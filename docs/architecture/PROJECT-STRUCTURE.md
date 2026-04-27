# FGA Project Structure - Scalable Architecture

## Overview

This document describes the scalable project structure for the Vasaris FGA authorization system, based on best practices from the Cimpress reference architecture. The structure separates concerns into distinct layers:

1. **Model Layer** - Authorization model definitions
2. **Data Layer** - Relationship tuples (data and test data)
3. **Test Layer** - Comprehensive test suites (with and without tuples)
4. **Automation Layer** - Deployment and synchronization scripts

## Directory Layout

```
vasaris-fga/
├── authorization-model.fga          # Primary FGA authorization model
├── store.fga.yaml                   # Legacy source file (reference only)
├── tuples.json                      # Deprecated: Use data/tuples.json instead
│
├── data/
│   └── tuples.json                  # Clean tuples in FGA JSON format
│                                     # Source of truth for all relationship data
│
├── tests/
│   ├── tests.yaml                   # Full test suite with embedded tuples
│   │                                 # Used for CI/CD and isolated testing
│   └── tests-live.yaml              # Live store tests (tuples only)
│                                     # Used against deployed FGA stores
│
├── scripts/
│   ├── extract-tuples-to-json.sh    # Extract tuples from store.fga.yaml (legacy)
│   ├── sync-tuples-to-tests.sh      # Sync data/tuples.json → tests/tests.yaml
│   ├── sync-tests-to-live.sh        # Promote tests.yaml → tests-live.yaml
│   ├── clean-store-tuples.sh        # Delete uppercase role tuples from store
│   └── deploy-clean-tuples.sh       # Import clean tuples to FGA store
│
├── docs/
│   ├── architecture/
│   │   └── PROJECT-STRUCTURE.md     # This file
│   ├── model-design-decisions.md    # Authorization model design rationale
│   ├── IDENTITY-AND-NAMING-CONVENTIONS.md
│   ├── HIERARCHICAL-PERMISSIONS.md
│   ├── CIS-PERMISSIONS-REQUIREMENTS.md
│   └── TEST-COVERAGE-REPORT.md
│
└── demo-app/                        # Reference demo application
    └── seed-data/
        └── demo-tuples.yaml         # Sample data for demonstrations
```

## Core Files

### 1. Authorization Model: `authorization-model.fga`

The primary FGA authorization model defining:
- Relationship definitions (user, object, relation)
- Permission rules and inheritance
- RBAC (Role-Based Access Control)
- ReBAC (Relationship-Based Access Control)
- ABAC (Attribute-Based Access Control) patterns

**Status**: Single source of truth for model definition

### 2. Data Layer: `data/tuples.json`

**Purpose**: Canonical representation of all relationship tuples

**Format**: FGA CLI JSON format
```json
{
  "tuples": [
    {
      "key": {
        "object": "role:business_getter",
        "relation": "assignee",
        "user": "user:alice"
      }
    }
  ]
}
```

**Key Features**:
- All role names are lowercase (business_getter, super_admin, etc.)
- Contains 56 tuples covering all permission patterns
- Machine-readable for automated deployment
- Serves as the authoritative data source

**Management**:
- Manually maintained in this scalable format
- Synced to `tests/tests.yaml` via `sync-tuples-to-tests.sh`
- Deployed to FGA store via `deploy-clean-tuples.sh`

### 3. Test Layer

#### `tests/tests.yaml` - Full Test Suite

**Purpose**: Comprehensive test suite with embedded tuples for CI/CD

**Contains**:
- Embedded tuples section (synced from `data/tuples.json`)
- All 12 test suites covering:
  1. RBAC - Role-based access patterns
  2. ReBAC - Relationship-based access patterns
  3. ABAC - Attribute-based access control
  4. Field-level permissions
  5. Message inheritance
  6. Phone permissions
  7. Service account access
  8. Public field access
  9. Standard field access
  10. Bidding agent special access
  11. Multi-role user scenarios
  12. Negative tests

**Usage**:
```bash
# Run tests against the authorization model
fga test --tests tests/tests.yaml
```

**Management**:
- Tests are manually maintained
- Tuples section synced via: `./scripts/sync-tuples-to-tests.sh`
- Should be version controlled

#### `tests/tests-live.yaml` - Live Store Tests

**Purpose**: Test suite for validation against deployed FGA stores

**Contains**:
- ONLY test definitions (no tuples section)
- Same 12 test suites as `tests.yaml`
- Designed to run against existing live stores

**Usage**:
```bash
# Test against a deployed FGA store
fga test --tests tests/tests-live.yaml --store-id <store-id>
```

**Synchronization**:
- Generated from `tests/tests.yaml` via: `./scripts/sync-tests-to-live.sh`
- Should be regenerated after any test updates

## Automation Scripts

### 1. `sync-tuples-to-tests.sh`

**Purpose**: Keep test suite tuples synchronized with source data

**Workflow**:
```
data/tuples.json → (Python YAML merge) → tests/tests.yaml (tuples section)
```

**Usage**:
```bash
./scripts/sync-tuples-to-tests.sh
```

**When to Run**:
- After updating `data/tuples.json`
- Before committing test changes
- As part of CI/CD pre-test validation

### 2. `sync-tests-to-live.sh`

**Purpose**: Generate live test suite from development test suite

**Workflow**:
```
tests/tests.yaml (extract tests) → tests/tests-live.yaml (remove tuples)
```

**Usage**:
```bash
./scripts/sync-tests-to-live.sh
```

**When to Run**:
- After adding or modifying tests
- Before deploying to staging/production
- As part of CD pipeline

### 3. `clean-store-tuples.sh`

**Purpose**: Remove all uppercase role tuples from a live FGA store

**Pattern Matched**:
- Tuples with role objects containing uppercase characters
- Examples: `role:BUSINESS_GETTER#assignee`, `role:SUPER_ADMIN#assignee`

**Prerequisites**:
- fga CLI installed
- FGA_STORE_ID environment variable set
- Proper authentication configured

**Usage**:
```bash
FGA_STORE_ID=01ARZ3NDEKTSV4RRFFQ69G5FAV ./scripts/clean-store-tuples.sh

# Or with explicit parameters
./scripts/clean-store-tuples.sh 01ARZ3NDEKTSV4RRFFQ69G5FAV https://api.openfga.dev
```

**Safety Features**:
- Interactive confirmation before deletion
- Reports number of tuples to be deleted
- Provides status feedback for each deletion

### 4. `deploy-clean-tuples.sh`

**Purpose**: Import clean (lowercase) tuples from JSON to FGA store

**Workflow**:
```
data/tuples.json → (fga CLI writes) → FGA Store
```

**Tuple Format Conversion**:
```
JSON: { "object": "role:business_getter", "relation": "assignee", "user": "user:alice" }
 ↓
CLI: role:business_getter#assignee@user:alice
```

**Prerequisites**:
- fga CLI installed
- FGA_STORE_ID environment variable set
- Authorization model already deployed
- Proper authentication configured

**Usage**:
```bash
FGA_STORE_ID=01ARZ3NDEKTSV4RRFFQ69G5FAV ./scripts/deploy-clean-tuples.sh

# Or with explicit parameters
./scripts/deploy-clean-tuples.sh 01ARZ3NDEKTSV4RRFFQ69G5FAV https://api.openfga.dev
```

**Operational Features**:
- Progress reporting every 10 tuples
- Detailed error logging
- Non-blocking error handling (reports failures but completes)

## Data Flow & Lifecycle

### Development Workflow

```
1. Authorization Model Changes
   ↓
   authorization-model.fga (edit)
   ↓
   ./tests/tests.yaml (update tests)

2. Data/Test Tuple Changes
   ↓
   data/tuples.json (edit)
   ↓
   ./scripts/sync-tuples-to-tests.sh
   ↓
   tests/tests.yaml (tuples section updated)
   ↓
   ./scripts/sync-tests-to-live.sh
   ↓
   tests/tests-live.yaml (generated)

3. Run Tests Locally
   ↓
   fga test --tests tests/tests.yaml
```

### Deployment Workflow

```
1. Authorization Model Deployment
   ↓
   fga model deploy --store-id <id>

2. Tuple Deployment
   ↓
   ./scripts/deploy-clean-tuples.sh

3. Live Store Validation
   ↓
   fga test --tests tests/tests-live.yaml --store-id <id>
```

### Cleanup Workflow (if needed)

```
1. Identify Uppercase Tuples
   ↓
   ./scripts/clean-store-tuples.sh

2. Deploy Clean Tuples
   ↓
   ./scripts/deploy-clean-tuples.sh
```

## Tuple Naming Conventions

### Role Names

All role names use **lowercase with underscores**:
- `business_getter` (not `BUSINESS_GETTER`)
- `super_admin` (not `SUPER_ADMIN`)
- `client_services` (not `CLIENT_SERVICES`)
- `service_read_write_all` (not `SERVICE_READ_WRITE_ALL`)

### Object Namespaces

```
role:<role-name>          # Role definitions
employee:<id>             # Employee records
customer:<id>             # Customer records
party:<id>                # Party/organization records
note:<id>                 # Notes attached to parties
phone:<id>                # Phone records
bidding_agent:<id>        # Bidding agent records
party_alias:<id>          # Party name aliases
party_public_fields:<id>  # Public field visibility
party_standard_fields:<id>  # Standard field visibility
party_sensitive_fields:<id> # Sensitive field visibility
add_party_alias_request:<id> # Request messages
get_party_request:<id>    # Request messages
```

### Relations

```
assignee                  # User assigned to a role
user                      # User ID link
owner                     # Ownership relation
business_getter           # Role-based access
super_admin              # Role-based access
bids                     # Role-based access
marketplace              # Role-based access
client_services          # Role-based access
service_read_write_all   # Role-based access
confidential_reader      # ABAC: Explicit grant
party                    # Hierarchy relation (child belongs to parent)
parent                   # Hierarchy relation (field belongs to object)
derives_from             # Message inheritance relation
can_read                 # Permission assertion
can_write                # Permission assertion
```

## Version Control

### What to Commit

- ✅ `authorization-model.fga` - Model source
- ✅ `data/tuples.json` - Canonical tuple data
- ✅ `tests/tests.yaml` - Test definitions and tuples
- ✅ `tests/tests-live.yaml` - Generated live tests
- ✅ `scripts/*.sh` - Automation scripts
- ✅ `docs/` - Documentation

### What NOT to Commit

- ❌ `.env` - Environment variables with credentials
- ❌ Store/Tenant IDs in scripts (use environment variables)
- ❌ API keys or authentication tokens

## CI/CD Integration

### Pre-commit

```bash
# Validate model
fga validate --file authorization-model.fga

# Validate tests
fga test --tests tests/tests.yaml

# Sync tuples before commit
./scripts/sync-tuples-to-tests.sh
./scripts/sync-tests-to-live.sh
```

### Continuous Integration

```bash
# Run all tests
fga test --tests tests/tests.yaml

# Generate test report
fga test --tests tests/tests.yaml --verbose
```

### Continuous Deployment

```bash
# Deploy model
fga model deploy --store-id <id>

# Deploy tuples
./scripts/deploy-clean-tuples.sh

# Validate live store
fga test --tests tests/tests-live.yaml --store-id <id>
```

## Migration from Legacy Format

### From `store.fga.yaml` to New Structure

1. **Extract tuples to JSON**:
   ```bash
   ./scripts/extract-tuples-to-json.sh
   ```

2. **Ensure lowercase role names**:
   - Review `data/tuples.json`
   - Convert all uppercase role names to lowercase

3. **Sync to test suite**:
   ```bash
   ./scripts/sync-tuples-to-tests.sh
   ```

4. **Generate live tests**:
   ```bash
   ./scripts/sync-tests-to-live.sh
   ```

5. **Verify**:
   ```bash
   fga test --tests tests/tests.yaml
   ```

6. **Commit**:
   ```bash
   git add data/tuples.json tests/tests.yaml tests/tests-live.yaml
   git commit -m "Migrate to scalable project structure"
   ```

## Tuple Statistics

**Current Setup**:
- Total tuples: 56
- User assignments: 12
- Party role permissions: 24
- Child object relations: 6
- Field permissions: 12
- Message inheritance: 2

**Coverage**:
- RBAC patterns: 6 test cases
- ReBAC patterns: 5 test cases
- ABAC patterns: 3 test cases
- Field-level access: 4 test cases
- Message inheritance: 2 test cases
- Special access cases: 4 test cases
- Multi-role scenarios: 2 test cases
- Negative tests: 5 test cases

## Troubleshooting

### Script Failures

**Problem**: `clean-store-tuples.sh` fails with "fga CLI not found"
- **Solution**: Install FGA CLI: `https://openfga.dev/docs/getting-started/install-sdk`

**Problem**: `deploy-clean-tuples.sh` fails with "Store ID not provided"
- **Solution**: Set `FGA_STORE_ID` environment variable or pass as argument

**Problem**: `sync-tuples-to-tests.sh` fails with YAML parsing errors
- **Solution**: Ensure PyYAML is installed: `pip install pyyaml`

### Test Failures

**Problem**: Tests fail with "relationship not defined"
- **Solution**: Verify the authorization model matches the test expectations

**Problem**: "tuple not found" errors
- **Solution**: Ensure tuples are deployed via `deploy-clean-tuples.sh`

## References

- **Cimpress Reference Architecture**: Foundation for this structure
- **FGA Documentation**: https://openfga.dev/docs
- **Test Coverage Report**: `docs/TEST-COVERAGE-REPORT.md`
- **Model Design Decisions**: `docs/model-design-decisions.md`

## Future Enhancements

1. **Automated Validation**: Add pre-commit hooks for structure validation
2. **Test Report Generation**: Generate HTML/JSON test reports
3. **Diff Tool**: Create tools to diff tuple changes between versions
4. **Backup/Restore**: Implement store backup and restore capabilities
5. **Multi-Store Support**: Extend scripts to manage multiple FGA stores
6. **Schema Validation**: Add JSON Schema validation for tuples
