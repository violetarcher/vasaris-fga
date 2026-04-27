# Migration Guide: Uppercase Tuples Cleanup

**Date**: 2026-04-27
**Issue**: Legacy uppercase role tuples exist in FGA store from previous deployments
**Status**: Architecture ready, manual cleanup required

## Problem

The FGA store `01KQ7PQ067F277AA84FRHJ9HWG` contains 27 tuples with uppercase role names from earlier iterations:
- `role:SUPER_ADMIN` (should be `role:super_admin`)
- `role:BUSINESS_GETTER` (should be `role:business_getter`)
- `role:SERVICE_READ_WRITE_ALL` (should be `role:service_read_write_all`)
- `role:CLIENT_SERVICES` (should be `role:client_services`)
- `role:BIDS` (should be `role:bids`)
- `role:MARKETPLACE` (should be `role:marketplace`)

These uppercase tuples coexist with the correct lowercase tuples, creating duplicates and inconsistency.

## New Architecture (Ready)

The project has been restructured following the Cimpress FGA Store pattern:

```
/vasaris-fga/
├── Model Layer
│   └── authorization-model.fga          # Authorization model
│
├── Data Layer
│   ├── data/tuples.json                 # 56 clean lowercase tuples (JSON)
│   └── data/delete-uppercase-tuples.json # 27 uppercase tuples to delete
│
├── Test Layer
│   ├── tests/tests.yaml                 # Local tests + embedded tuples
│   └── tests/tests-live.yaml            # Live store tests (no tuples)
│
├── Automation Layer
│   ├── scripts/sync-tuples-to-tests.sh  # Sync JSON → YAML
│   ├── scripts/sync-tests-to-live.sh    # Promote tests to live
│   ├── scripts/clean-store-tuples.sh    # Delete uppercase tuples
│   └── scripts/deploy-clean-tuples.sh   # Import clean tuples
│
└── Documentation
    ├── docs/architecture/PROJECT-STRUCTURE.md  # Architecture guide
    └── MIGRATION-GUIDE.md                      # This file
```

## Manual Cleanup Steps

Since the FGA CLI has issues with client credential auth for tuple deletion, here are the manual steps:

### Option 1: Via FGA Dashboard (Recommended)

1. Go to https://dashboard.fga.dev/stores/01KQ7PQ067F277AA84FRHJ9HWG
2. Navigate to "Relationship Tuples"
3. Delete tuples matching these patterns (27 tuples):
   - `role:SUPER_ADMIN` (any relation, any object)
   - `role:BUSINESS_GETTER` (any relation, any object)
   - `role:SERVICE_READ_WRITE_ALL` (any relation, any object)
   - `role:CLIENT_SERVICES` (any relation, any object)
   - `role:BIDS` (any relation, any object)
   - `role:MARKETPLACE` (any relation, any object)

**List of Exact Tuples to Delete**:

```
1.  user:charlie → assignee → role:SUPER_ADMIN
2.  user:dana → assignee → role:BIDS
3.  user:dana → assignee → role:MARKETPLACE
4.  user:eve → assignee → role:CLIENT_SERVICES
5.  user:alice → assignee → role:BUSINESS_GETTER
6.  user:service-account-001 → assignee → role:SERVICE_READ_WRITE_ALL
7.  role:SUPER_ADMIN#assignee → super_admin → party:default
8.  role:SUPER_ADMIN#assignee → super_admin → party:acme-corp
9.  role:SUPER_ADMIN#assignee → super_admin → party:tech-startup-inc
10. role:SUPER_ADMIN#assignee → super_admin → party:12345
11. role:SUPER_ADMIN#assignee → super_admin → party_alias:default
12. role:SUPER_ADMIN#assignee → super_admin → party_public_fields:default
13. role:SUPER_ADMIN#assignee → super_admin → party_public_fields:acme-corp
14. role:SUPER_ADMIN#assignee → super_admin → party_standard_fields:default
15. role:SUPER_ADMIN#assignee → super_admin → party_standard_fields:acme-corp
16. role:SUPER_ADMIN#assignee → super_admin → party_sensitive_fields:default
17. role:SUPER_ADMIN#assignee → super_admin → party_sensitive_fields:acme-corp
18. role:BUSINESS_GETTER#assignee → business_getter → party:default
19. role:BUSINESS_GETTER#assignee → business_getter → party:acme-corp
20. role:BUSINESS_GETTER#assignee → business_getter → party:tech-startup-inc
21. role:BUSINESS_GETTER#assignee → business_getter → party_alias:default
22. role:BUSINESS_GETTER#assignee → business_getter → party_standard_fields:default
23. role:BUSINESS_GETTER#assignee → business_getter → party_standard_fields:acme-corp
24. role:SERVICE_READ_WRITE_ALL#assignee → service_read_write_all → party:default
25. role:SERVICE_READ_WRITE_ALL#assignee → service_read_write_all → party:acme-corp
26. role:SERVICE_READ_WRITE_ALL#assignee → service_read_write_all → party:tech-startup-inc
27. role:SERVICE_READ_WRITE_ALL#assignee → service_read_write_all → party:confidential-client-a
```

### Option 2: Via FGA API (Advanced)

Use the FGA API directly with curl:

```bash
source .env

# Get access token
ACCESS_TOKEN=$(curl -s -X POST "https://auth.fga.dev/oauth/token" \
  -H "Content-Type: application/json" \
  -d "{
    \"client_id\": \"$FGA_CLIENT_ID\",
    \"client_secret\": \"$FGA_CLIENT_SECRET\",
    \"audience\": \"https://api.us1.fga.dev/\",
    \"grant_type\": \"client_credentials\"
  }" | jq -r '.access_token')

# Delete each uppercase tuple
cat data/delete-uppercase-tuples.json | jq -c '.[]' | while read tuple; do
  curl -X POST "https://api.us1.fga.dev/stores/$FGA_STORE_ID/write" \
    -H "Authorization: Bearer $ACCESS_TOKEN" \
    -H "Content-Type: application/json" \
    -d "{\"deletes\":{\"tuple_keys\":[$tuple]}}"
  echo "Deleted: $tuple"
done
```

## Verification

After cleanup, verify the store only has lowercase tuples:

```bash
source .env
fga tuple read \
  --store-id "$FGA_STORE_ID" \
  --config /dev/null \
  --api-url "https://api.us1.fga.dev" \
  --client-id "$FGA_CLIENT_ID" \
  --client-secret "$FGA_CLIENT_SECRET" \
  --api-token-issuer "auth.fga.dev" \
  --api-audience "https://api.us1.fga.dev/" \
  --output-format json \
  --max-pages 10 | grep -i "SUPER_ADMIN\|BUSINESS_GETTER\|SERVICE_READ_WRITE_ALL\|CLIENT_SERVICES\|BIDS\|MARKETPLACE"
```

Should return no results (empty).

## Testing After Cleanup

Run tests against the cleaned store:

```bash
# Test with live store data
fga model test \
  --store-id "$FGA_STORE_ID" \
  --config /dev/null \
  --api-url "https://api.us1.fga.dev" \
  --client-id "$FGA_CLIENT_ID" \
  --client-secret "$FGA_CLIENT_SECRET" \
  --api-token-issuer "auth.fga.dev" \
  --api-audience "https://api.us1.fga.dev/" \
  --tests tests/tests-live.yaml
```

Expected: All 12 tests passing (74/74 checks).

## New Workflow (After Cleanup)

### 1. Local Development & Testing

```bash
# Edit tuples
vim data/tuples.json

# Sync to test file
bash scripts/sync-tuples-to-tests.sh

# Run local tests (with embedded tuples)
fga model test --tests tests/tests.yaml

# All passing? Promote to live tests
bash scripts/sync-tests-to-live.sh
```

### 2. Deploy to Production

```bash
# Import model + tuples
fga store import \
  --file tests/tests.yaml \
  --store-id "$FGA_STORE_ID" \
  --config /dev/null \
  --api-url "https://api.us1.fga.dev" \
  --client-id "$FGA_CLIENT_ID" \
  --client-secret "$FGA_CLIENT_SECRET" \
  --api-token-issuer "auth.fga.dev" \
  --api-audience "https://api.us1.fga.dev/"
```

### 3. Validate Production

```bash
# Test against live store
fga model test \
  --store-id "$FGA_STORE_ID" \
  --tests tests/tests-live.yaml \
  --config /dev/null \
  --api-url "https://api.us1.fga.dev" \
  --client-id "$FGA_CLIENT_ID" \
  --client-secret "$FGA_CLIENT_SECRET" \
  --api-token-issuer "auth.fga.dev" \
  --api-audience "https://api.us1.fga.dev/"
```

## Benefits of New Architecture

1. **Separation of Concerns**: Model, data, tests clearly separated
2. **Scalability**: JSON format supports thousands of tuples
3. **Automation**: Sync scripts keep everything consistent
4. **Dual Testing**: Local tests (fast) vs live tests (production validation)
5. **CI/CD Ready**: All operations scriptable
6. **Version Control**: Data and tests versioned alongside model
7. **No Hard-Coding**: Tuples stored in data files, not application code

## Files Ready to Commit

All new architecture files are staged and ready:

```bash
git status
```

Should show:
- `data/tuples.json` (new)
- `data/delete-uppercase-tuples.json` (new)
- `tests/tests.yaml` (new)
- `tests/tests-live.yaml` (new)
- `scripts/sync-tuples-to-tests.sh` (new)
- `scripts/sync-tests-to-live.sh` (new)
- `scripts/clean-store-tuples.sh` (new)
- `scripts/deploy-clean-tuples.sh` (new)
- `docs/architecture/PROJECT-STRUCTURE.md` (new)
- `MIGRATION-GUIDE.md` (new)

## Next Steps

1. **Manually delete uppercase tuples** from FGA dashboard (27 tuples)
2. **Verify cleanup** using grep command above
3. **Run live tests** to confirm all 12 tests pass
4. **Commit new architecture** to Git (with your permission)
5. **Push to GitHub** (with your explicit permission)
6. **Update README.md** to reference new workflow

## Support

For questions or issues:
- Check `docs/architecture/PROJECT-STRUCTURE.md` for detailed architecture
- Review Cimpress reference: `/Users/violet.archer/Documents/Auth0CustomApps/Cimpress FGA Store`
- FGA Documentation: https://openfga.dev/docs

---

**Status**: Architecture complete, awaiting manual tuple cleanup via dashboard.
