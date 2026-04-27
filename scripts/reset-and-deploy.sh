#!/bin/bash
# Reset FGA store and deploy clean tuples
# This script:
# 1. Deletes ALL tuples from the store
# 2. Imports clean tuples from tests/tests.yaml

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"

# Load environment
if [ -f "$PROJECT_ROOT/.env" ]; then
    source "$PROJECT_ROOT/.env"
else
    echo "ERROR: .env file not found"
    exit 1
fi

if [ -z "$FGA_STORE_ID" ]; then
    echo "ERROR: FGA_STORE_ID not set in .env"
    exit 1
fi

echo "=========================================="
echo "FGA Store Reset and Clean Deploy"
echo "=========================================="
echo "Store ID: $FGA_STORE_ID"
echo "API URL:  $FGA_API_URL"
echo ""

# Step 1: Export all current tuples to backup
echo "Step 1: Backing up current tuples..."
BACKUP_FILE="$PROJECT_ROOT/data/tuples-backup-$(date +%Y%m%d-%H%M%S).json"

fga tuple read \
  --store-id="$FGA_STORE_ID" \
  --config /dev/null \
  --api-url="$FGA_API_URL" \
  --client-id="$FGA_CLIENT_ID" \
  --client-secret="$FGA_CLIENT_SECRET" \
  --api-token-issuer="$FGA_API_TOKEN_ISSUER" \
  --api-audience="$FGA_API_AUDIENCE" \
  --output-format=json \
  --max-pages=10 > "$BACKUP_FILE"

BACKUP_COUNT=$(jq '.tuples | length' "$BACKUP_FILE")
echo "✅ Backed up $BACKUP_COUNT tuples to:"
echo "   $BACKUP_FILE"
echo ""

# Step 2: Delete all tuples from store
echo "Step 2: Deleting all tuples from store..."
echo "   (This will clear all existing relationship data)"
echo ""
read -p "Continue? (yes/no): " confirm

if [ "$confirm" != "yes" ]; then
    echo "Aborted."
    exit 0
fi

# Create delete file with all tuples
jq '{tuples: [.tuples[] | .key]}' "$BACKUP_FILE" > /tmp/delete-all-tuples.json

# Note: FGA CLI doesn't support bulk delete with --file properly
# We need to use the API directly or delete via dashboard
echo ""
echo "⚠️  FGA CLI doesn't support reliable bulk tuple deletion."
echo ""
echo "Please delete tuples manually via one of these methods:"
echo ""
echo "METHOD 1: Via Dashboard (Recommended)"
echo "  1. Go to: https://dashboard.fga.dev/stores/$FGA_STORE_ID"
echo "  2. Navigate to 'Relationship Tuples'"
echo "  3. Click 'Delete All Tuples' or delete individually"
echo ""
echo "METHOD 2: Via API (Advanced)"
echo "  Run this command after getting access token:"
echo "  curl -X POST \"$FGA_API_URL/stores/$FGA_STORE_ID/write\" \\"
echo "    -H \"Authorization: Bearer \$ACCESS_TOKEN\" \\"
echo "    -H \"Content-Type: application/json\" \\"
echo "    -d @/tmp/delete-all-tuples.json"
echo ""
read -p "Press ENTER after you've deleted all tuples from the dashboard..."

# Step 3: Import clean tuples
echo ""
echo "Step 3: Importing clean tuples from tests/tests.yaml..."

fga store import \
  --file="$PROJECT_ROOT/tests/tests.yaml" \
  --store-id="$FGA_STORE_ID" \
  --config /dev/null \
  --api-url="$FGA_API_URL" \
  --client-id="$FGA_CLIENT_ID" \
  --client-secret="$FGA_CLIENT_SECRET" \
  --api-token-issuer="$FGA_API_TOKEN_ISSUER" \
  --api-audience="$FGA_API_AUDIENCE" \
  --max-tuples-per-write=100

echo ""
echo "✅ Clean tuples imported!"
echo ""

# Step 4: Verify
echo "Step 4: Verifying store..."
fga tuple read \
  --store-id="$FGA_STORE_ID" \
  --config /dev/null \
  --api-url="$FGA_API_URL" \
  --client-id="$FGA_CLIENT_ID" \
  --client-secret="$FGA_CLIENT_SECRET" \
  --api-token-issuer="$FGA_API_TOKEN_ISSUER" \
  --api-audience="$FGA_API_AUDIENCE" \
  --output-format=json \
  --max-pages=10 > /tmp/verify-tuples.json

VERIFY_COUNT=$(jq '.tuples | length' /tmp/verify-tuples.json)
echo "✅ Verified: $VERIFY_COUNT tuples in store"

# Check for uppercase roles
UPPERCASE_COUNT=$(jq '[.tuples[] | select(.key.user | test("role:[A-Z]")) or select(.key.object | test("role:[A-Z]"))] | length' /tmp/verify-tuples.json)

if [ "$UPPERCASE_COUNT" -eq 0 ]; then
    echo "✅ No uppercase role names found - store is clean!"
else
    echo "⚠️  Warning: $UPPERCASE_COUNT uppercase tuples still exist"
    jq '[.tuples[] | select(.key.user | test("role:[A-Z]")) or select(.key.object | test("role:[A-Z]"))]' /tmp/verify-tuples.json
fi

echo ""
echo "=========================================="
echo "Reset Complete!"
echo "=========================================="
echo "Backup:   $BACKUP_FILE"
echo "Tuples:   $VERIFY_COUNT deployed"
echo "Uppercase: $UPPERCASE_COUNT remaining"
echo ""
echo "Next steps:"
echo "  1. Test: fga model test --tests tests/tests-live.yaml"
echo "  2. Verify dashboard: https://dashboard.fga.dev/stores/$FGA_STORE_ID"
