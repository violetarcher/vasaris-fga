#!/bin/bash
# Simple reset: Read all tuples, create delete file, delete via CLI, then import clean

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"

source "$PROJECT_ROOT/.env"

echo "=========================================="
echo "Simple FGA Store Reset"
echo "=========================================="
echo ""

# Step 1: Backup
echo "Step 1: Backing up tuples..."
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

COUNT=$(jq '.tuples | length' "$BACKUP_FILE")
echo "✅ Backed up $COUNT tuples"
echo ""

# Step 2: Create delete file (array of tuple keys)
echo "Step 2: Creating delete file..."
jq '[.tuples[].key]' "$BACKUP_FILE" > "$PROJECT_ROOT/data/delete-all.json"
echo "✅ Delete file created: data/delete-all.json"
echo ""

# Step 3: Delete all tuples
echo "Step 3: Deleting all tuples..."
echo "Running: fga tuple delete --file data/delete-all.json"

fga tuple delete \
  --store-id="$FGA_STORE_ID" \
  --config /dev/null \
  --api-url="$FGA_API_URL" \
  --client-id="$FGA_CLIENT_ID" \
  --client-secret="$FGA_CLIENT_SECRET" \
  --api-token-issuer="$FGA_API_TOKEN_ISSUER" \
  --api-audience="$FGA_API_AUDIENCE" \
  --file="$PROJECT_ROOT/data/delete-all.json"

echo ""

# Step 4: Verify empty
echo "Step 4: Verifying store is empty..."
fga tuple read \
  --store-id="$FGA_STORE_ID" \
  --config /dev/null \
  --api-url="$FGA_API_URL" \
  --client-id="$FGA_CLIENT_ID" \
  --client-secret="$FGA_CLIENT_SECRET" \
  --api-token-issuer="$FGA_API_TOKEN_ISSUER" \
  --api-audience="$FGA_API_AUDIENCE" \
  --output-format=json \
  --max-pages=1 > /tmp/verify.json

REMAINING=$(jq '.tuples | length' /tmp/verify.json)

if [ "$REMAINING" -eq 0 ]; then
    echo "✅ Store is empty"
else
    echo "⚠️  Warning: $REMAINING tuples still remain"
    jq '.tuples' /tmp/verify.json
    exit 1
fi
echo ""

# Step 5: Import clean tuples
echo "Step 5: Importing clean tuples..."
echo "File: tests/tests.yaml needs model_file path fix..."

# Fix the model_file path in tests.yaml temporarily
sed 's|model_file: authorization-model.fga|model_file: ../authorization-model.fga|' "$PROJECT_ROOT/tests/tests.yaml" > /tmp/tests-fixed.yaml

fga store import \
  --file=/tmp/tests-fixed.yaml \
  --store-id="$FGA_STORE_ID" \
  --config /dev/null \
  --api-url="$FGA_API_URL" \
  --client-id="$FGA_CLIENT_ID" \
  --client-secret="$FGA_CLIENT_SECRET" \
  --api-token-issuer="$FGA_API_TOKEN_ISSUER" \
  --api-audience="$FGA_API_AUDIENCE"

echo ""

# Step 6: Final check
echo "Step 6: Final verification..."
fga tuple read \
  --store-id="$FGA_STORE_ID" \
  --config /dev/null \
  --api-url="$FGA_API_URL" \
  --client-id="$FGA_CLIENT_ID" \
  --client-secret="$FGA_CLIENT_SECRET" \
  --api-token-issuer="$FGA_API_TOKEN_ISSUER" \
  --api-audience="$FGA_API_AUDIENCE" \
  --output-format=json \
  --max-pages=10 > /tmp/final.json

FINAL_COUNT=$(jq '.tuples | length' /tmp/final.json)
echo "✅ Store has $FINAL_COUNT tuples"

# Check for uppercase
UPPERCASE=$(jq '[.tuples[] | select(.key.user | test("role:[A-Z]")) or select(.key.object | test("role:[A-Z]"))] | length' /tmp/final.json)

if [ "$UPPERCASE" -eq 0 ]; then
    echo "✅✅✅ No uppercase roles - CLEAN!"
else
    echo "⚠️  Found $UPPERCASE uppercase tuples:"
    jq '[.tuples[] | select(.key.user | test("role:[A-Z]")) or select(.key.object | test("role:[A-Z]"))]' /tmp/final.json
fi

echo ""
echo "=========================================="
echo "Reset Complete!"
echo "=========================================="
echo "Backup:   $BACKUP_FILE"
echo "Deleted:  $COUNT tuples"
echo "Imported: $FINAL_COUNT tuples"
echo "Uppercase: $UPPERCASE"
