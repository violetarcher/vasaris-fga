# Quick Start Guide

## Clean Up Uppercase Tuples

Run the reset script to delete all tuples and import clean ones:

```bash
bash scripts/reset-and-deploy.sh
```

This will:
1. ✅ Backup current tuples to `data/tuples-backup-YYYYMMDD-HHMMSS.json`
2. ⚠️  Prompt you to delete all tuples via dashboard
3. ✅ Import 56 clean lowercase tuples from `tests/tests.yaml`
4. ✅ Verify no uppercase roles remain

## Development Workflow

### 1. Edit Tuples

```bash
vim data/tuples.json
```

### 2. Sync to Test File

```bash
bash scripts/sync-tuples-to-tests.sh
```

### 3. Test Locally

```bash
source .env
fga model test --tests tests/tests.yaml
```

### 4. Deploy to Store

```bash
source .env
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

### 5. Test Live Store

```bash
bash scripts/sync-tests-to-live.sh  # Generate live test file

source .env
fga model test \
  --tests tests/tests-live.yaml \
  --store-id "$FGA_STORE_ID" \
  --config /dev/null \
  --api-url "$FGA_API_URL" \
  --client-id "$FGA_CLIENT_ID" \
  --client-secret "$FGA_CLIENT_SECRET" \
  --api-token-issuer "$FGA_API_TOKEN_ISSUER" \
  --api-audience "$FGA_API_AUDIENCE"
```

## Project Structure

```
/vasaris-fga/
├── authorization-model.fga       # Model definition
├── data/
│   ├── tuples.json              # 56 clean tuples (source of truth)
│   └── delete-uppercase-tuples.json  # Legacy cleanup list
├── tests/
│   ├── tests.yaml               # Local testing (embedded tuples)
│   └── tests-live.yaml          # Live store testing (no tuples)
├── scripts/
│   ├── reset-and-deploy.sh      # Clean slate deployment
│   ├── sync-tuples-to-tests.sh  # JSON → YAML sync
│   └── sync-tests-to-live.sh    # Local → Live promotion
└── docs/
    └── architecture/
        └── PROJECT-STRUCTURE.md  # Full architecture guide
```

## Key Scripts

| Script | Purpose | When to Use |
|--------|---------|-------------|
| `reset-and-deploy.sh` | Delete all + import clean | First time setup, major cleanup |
| `sync-tuples-to-tests.sh` | Sync JSON → YAML | After editing tuples.json |
| `sync-tests-to-live.sh` | Generate live test file | Before live testing |

## Common Commands

```bash
# Validate model
fga model validate --file authorization-model.fga

# Run local tests (fast)
fga model test --tests tests/tests.yaml

# Run live tests (uses store data)
fga model test --tests tests/tests-live.yaml --store-id $FGA_STORE_ID

# Read tuples from store
fga tuple read --store-id $FGA_STORE_ID --output-format json

# Check specific permission
fga query check user:alice can_read party:acme-corp --store-id $FGA_STORE_ID
```

## Environment Variables (.env)

```bash
FGA_STORE_ID=01KQ7PQ067F277AA84FRHJ9HWG
FGA_API_URL=https://api.us1.fga.dev
FGA_CLIENT_ID=<your-client-id>
FGA_CLIENT_SECRET=<your-client-secret>
FGA_API_TOKEN_ISSUER=auth.fga.dev
FGA_API_AUDIENCE=https://api.us1.fga.dev/
```

## Documentation

- **ARCHITECTURE-SUMMARY.md** - High-level architecture overview
- **MIGRATION-GUIDE.md** - Uppercase tuple cleanup guide
- **docs/architecture/PROJECT-STRUCTURE.md** - Detailed architecture (13 KB)
- **docs/TEST-COVERAGE-REPORT.md** - Test suite documentation

## Dashboard

https://dashboard.fga.dev/stores/01KQ7PQ067F277AA84FRHJ9HWG

## Next Steps

1. Run `bash scripts/reset-and-deploy.sh` to clean up uppercase tuples
2. Test with `fga model test --tests tests/tests-live.yaml`
3. Commit changes (awaiting your permission)
4. Start 2-day deep dive development!
