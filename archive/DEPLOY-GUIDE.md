# Deployment Guide

## Quick Deploy

Run this script to deploy everything:

```bash
./deploy-to-fga.sh
```

## Manual Deployment

If you prefer to deploy step-by-step:

### Step 1: Set up credentials

Your credentials are already in `.env`:
- Store ID: `01KQ7PQ067F277AA84FRHJ9HWG`
- API URL: `https://api.us1.fga.dev`

### Step 2: Deploy the model

```bash
export FGA_STORE_ID="01KQ7PQ067F277AA84FRHJ9HWG"

fga model write --store-id "$FGA_STORE_ID" --file authorization-model.fga
```

### Step 3: Load all tuples

```bash
# Load users and role assignments
fga tuple write --store-id "$FGA_STORE_ID" --file tuples/users.yaml

# Load party permissions
fga tuple write --store-id "$FGA_STORE_ID" --file tuples/parties.yaml

# Load ownership relations
fga tuple write --store-id "$FGA_STORE_ID" --file tuples/ownership.yaml

# Load field-level permissions
fga tuple write --store-id "$FGA_STORE_ID" --file tuples/field-permissions.yaml
```

### Step 4: Verify deployment

```bash
# Test 1: Can Alice (BUSINESS_GETTER) read acme-corp?
fga query check --store-id "$FGA_STORE_ID" \
  user:alice@example.com can_read party:acme-corp
# Expected: yes ✅

# Test 2: Can Alice read sensitive fields?
fga query check --store-id "$FGA_STORE_ID" \
  user:alice@example.com can_read party_sensitive_fields:acme-corp-sensitive
# Expected: no ✅

# Test 3: Can Bob (customer) read their party?
fga query check --store-id "$FGA_STORE_ID" \
  customer:12345 can_read party:12345
# Expected: yes ✅

# Test 4: Can Bob read another party?
fga query check --store-id "$FGA_STORE_ID" \
  customer:12345 can_read party:acme-corp
# Expected: no ✅
```

All 4 tests should pass!

## Test in Dashboard

1. Go to https://dashboard.fga.dev
2. Select store: `01KQ7PQ067F277AA84FRHJ9HWG`
3. Use the test assertions in `dashboard-test-assertions.md`
4. Run the 37 test cases to verify everything works

## What Gets Deployed

### Authorization Model
- 16 types (user, role, 4 domain objects, 12 field groups, 2 message types)
- 7 representative roles
- RBAC, ReBAC, and field-level authorization patterns

### Tuples (~150 total)
- **5 demo users** with role assignments
  - Alice (BUSINESS_GETTER)
  - Bob (CUSTOMER, owns party:12345)
  - Charlie (SUPER_ADMIN)
  - Dana (BIDS + MARKETPLACE)
  - Eve (CLIENT_SERVICES)

- **10 sample parties**
  - 8 standard parties
  - 2 confidential parties

- **Ownership relations**
  - Customer:12345 owns party:12345
  - Notes, phones owned by parties

- **Field-level permissions**
  - Public, standard, sensitive field groups
  - Role-specific access rules

## Next Steps

After deployment:
- ✅ Test in dashboard (37 test assertions)
- ✅ Try manual checks via CLI
- ✅ Set up demo application
- ✅ Performance testing

See `dashboard-test-assertions.md` for complete test suite.
