# Quick Deployment Guide

## ✅ Everything is Ready - Just Needs Authentication

The model is validated (26/26 tests passing), tuples are prepared, and deployment files are ready. You just need to run 2 commands:

## Step 1: Authenticate (One-Time)

```bash
fga login
```

This opens a browser to authenticate with your FGA dashboard account.

## Step 2: Deploy Everything

```bash
# Option A: Use store import (RECOMMENDED - includes assertions in dashboard)
fga store import --file store.fga.yaml --store-id "01KQ7PQ067F277AA84FRHJ9HWG"

# OR Option B: Manual deployment
source .env
fga model write --store-id "$FGA_STORE_ID" --file authorization-model.fga
fga tuple write --store-id "$FGA_STORE_ID" --file tuples/users.yaml
fga tuple write --store-id "$FGA_STORE_ID" --file tuples/parties.yaml
fga tuple write --store-id "$FGA_STORE_ID" --file tuples/ownership.yaml
fga tuple write --store-id "$FGA_STORE_ID" --file tuples/field-permissions.yaml
```

## Step 3: Verify Deployment

```bash
export FGA_STORE_ID="01KQ7PQ067F277AA84FRHJ9HWG"

# Quick tests
fga query check --store-id "$FGA_STORE_ID" user:alice@example.com can_read party:acme-corp
# Expected: yes ✅

fga query check --store-id "$FGA_STORE_ID" user:alice@example.com can_read party_sensitive_fields:acme-corp-sensitive
# Expected: no ✅

fga query check --store-id "$FGA_STORE_ID" customer:12345 can_read party:12345
# Expected: yes ✅

fga query check --store-id "$FGA_STORE_ID" customer:12345 can_read party:acme-corp
# Expected: no ✅
```

## Step 4: Test in Dashboard

1. Go to https://dashboard.fga.dev
2. Select store: `01KQ7PQ067F277AA84FRHJ9HWG`
3. If you used `fga store import`, you'll see 5 test scenarios already loaded in the Assertions tab!
4. For comprehensive testing, use `dashboard-test-assertions.md` (37 test cases)

---

## What Gets Deployed

### store.fga.yaml (Option A)
- ✅ Authorization model (16 types, 7 roles)
- ✅ ~90 tuples (users, parties, ownership, field permissions)
- ✅ 5 test scenarios visible in dashboard

### Manual files (Option B)
- ✅ authorization-model.fga
- ✅ tuples/users.yaml (6 users)
- ✅ tuples/parties.yaml (10 parties)
- ✅ tuples/ownership.yaml (customer ownership, notes)
- ✅ tuples/field-permissions.yaml (field groups)

---

## Why Authentication is Required

The FGA CLI uses OAuth to connect to dashboard.fga.dev, even with client credentials in .env. The `fga login` command:
- Opens browser to dashboard.fga.dev
- Authenticates your account
- Stores auth token locally (~/.fga/credentials)
- Works for all subsequent commands

**One-time setup**: After `fga login`, you won't need to authenticate again unless you clear credentials.

---

## Troubleshooting

### "Error: authentication required"
Run: `fga login`

### "Error: store not found"
Verify store ID: `fga store list`

### Tests failing
Check model deployed: `fga model get --store-id "$FGA_STORE_ID" --format fga | head -20`

---

## Next Steps After Deployment

1. ✅ Run 4 quick verification tests above
2. ✅ Test all 37 cases in dashboard (dashboard-test-assertions.md)
3. ✅ Set up demo application (demo-app/)
4. ✅ Performance testing
5. ✅ Production planning

---

**Estimated Time**: 2 minutes after authentication
