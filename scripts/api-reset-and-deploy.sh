#!/bin/bash
# API-based reset and deploy - deletes all tuples via API, then imports clean ones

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

echo "=========================================="
echo "FGA Store API Reset and Deploy"
echo "=========================================="
echo "Store ID: $FGA_STORE_ID"
echo ""

# Step 1: Get OAuth access token
echo "Step 1: Getting OAuth access token..."
ACCESS_TOKEN=$(curl -s -X POST "https://$FGA_API_TOKEN_ISSUER/oauth/token" \
  -H "Content-Type: application/json" \
  -d "{
    \"client_id\": \"$FGA_CLIENT_ID\",
    \"client_secret\": \"$FGA_CLIENT_SECRET\",
    \"audience\": \"$FGA_API_AUDIENCE\",
    \"grant_type\": \"client_credentials\"
  }" | jq -r '.access_token')

if [ -z "$ACCESS_TOKEN" ] || [ "$ACCESS_TOKEN" == "null" ]; then
    echo "ERROR: Failed to get access token"
    exit 1
fi

echo "✅ Access token obtained"
echo ""

# Step 2: Read all current tuples
echo "Step 2: Reading all tuples from store..."
BACKUP_FILE="$PROJECT_ROOT/data/tuples-backup-$(date +%Y%m%d-%H%M%S).json"

curl -s -X POST "$FGA_API_URL/stores/$FGA_STORE_ID/read" \
  -H "Authorization: Bearer $ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{}' > "$BACKUP_FILE"

TUPLE_COUNT=$(jq '.tuples | length' "$BACKUP_FILE")
echo "✅ Backed up $TUPLE_COUNT tuples to:"
echo "   $BACKUP_FILE"
echo ""

# Step 3: Delete all tuples via API (batch delete)
echo "Step 3: Deleting all $TUPLE_COUNT tuples via API..."

# Extract just the keys for deletion
jq '{tuple_keys: [.tuples[].key]}' "$BACKUP_FILE" > /tmp/delete_payload.json

# Delete in batches of 10 (API limit per write)
TOTAL_TUPLES=$(jq '.tuple_keys | length' /tmp/delete_payload.json)
BATCH_SIZE=10
BATCHES=$(( ($TOTAL_TUPLES + $BATCH_SIZE - 1) / $BATCH_SIZE ))

echo "Deleting in $BATCHES batches of up to $BATCH_SIZE tuples..."

for ((i=0; i<$BATCHES; i++)); do
    START=$(($i * $BATCH_SIZE))

    # Create batch payload
    jq "{deletes: {tuple_keys: .tuple_keys[$START:$START+$BATCH_SIZE]}}" /tmp/delete_payload.json > /tmp/batch_delete.json

    BATCH_COUNT=$(jq '.deletes.tuple_keys | length' /tmp/batch_delete.json)

    # Send delete request
    RESPONSE=$(curl -s -X POST "$FGA_API_URL/stores/$FGA_STORE_ID/write" \
      -H "Authorization: Bearer $ACCESS_TOKEN" \
      -H "Content-Type: application/json" \
      -d @/tmp/batch_delete.json)

    # Check for errors
    ERROR=$(echo "$RESPONSE" | jq -r '.code // empty')
    if [ ! -z "$ERROR" ]; then
        echo "ERROR in batch $((i+1)): $RESPONSE"
        exit 1
    fi

    echo "  ✅ Batch $((i+1))/$BATCHES: Deleted $BATCH_COUNT tuples"
done

echo "✅ All tuples deleted"
echo ""

# Step 4: Verify deletion
echo "Step 4: Verifying deletion..."
VERIFY=$(curl -s -X POST "$FGA_API_URL/stores/$FGA_STORE_ID/read" \
  -H "Authorization: Bearer $ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{}')

REMAINING=$(echo "$VERIFY" | jq '.tuples | length')

if [ "$REMAINING" -eq 0 ]; then
    echo "✅ Store is empty - all tuples deleted"
else
    echo "⚠️  Warning: $REMAINING tuples still remain"
    echo "$VERIFY" | jq '.tuples[].key'
fi
echo ""

# Step 5: Import clean tuples
echo "Step 5: Importing 56 clean tuples from tests/tests.yaml..."

fga store import \
  --file="$PROJECT_ROOT/tests/tests.yaml" \
  --store-id="$FGA_STORE_ID" \
  --config /dev/null \
  --api-url="$FGA_API_URL" \
  --client-id="$FGA_CLIENT_ID" \
  --client-secret="$FGA_CLIENT_SECRET" \
  --api-token-issuer="$FGA_API_TOKEN_ISSUER" \
  --api-audience="$FGA_API_AUDIENCE" 2>&1 | tail -5

echo ""

# Step 6: Final verification
echo "Step 6: Final verification..."
FINAL=$(curl -s -X POST "$FGA_API_URL/stores/$FGA_STORE_ID/read" \
  -H "Authorization: Bearer $ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{}')

FINAL_COUNT=$(echo "$FINAL" | jq '.tuples | length')
echo "✅ Store now has $FINAL_COUNT tuples"

# Check for uppercase roles
echo "$FINAL" > /tmp/final_tuples.json
UPPERCASE_COUNT=$(jq '[.tuples[] | select(.key.user | contains("role:SUPER_ADMIN") or contains("role:BUSINESS_GETTER") or contains("role:SERVICE_READ_WRITE_ALL") or contains("role:CLIENT_SERVICES") or contains("role:BIDS") or contains("role:MARKETPLACE")) or select(.key.object | contains("role:SUPER_ADMIN") or contains("role:BUSINESS_GETTER") or contains("role:SERVICE_READ_WRITE_ALL") or contains("role:CLIENT_SERVICES") or contains("role:BIDS") or contains("role:MARKETPLACE"))] | length' /tmp/final_tuples.json)

echo ""
if [ "$UPPERCASE_COUNT" -eq 0 ]; then
    echo "✅✅✅ SUCCESS! No uppercase role names found - store is clean!"
else
    echo "⚠️  Warning: $UPPERCASE_COUNT uppercase tuples still exist:"
    jq '[.tuples[] | select(.key.user | contains("role:SUPER_ADMIN") or contains("role:BUSINESS_GETTER") or contains("role:SERVICE_READ_WRITE_ALL") or contains("role:CLIENT_SERVICES") or contains("role:BIDS") or contains("role:MARKETPLACE")) or select(.key.object | contains("role:SUPER_ADMIN") or contains("role:BUSINESS_GETTER") or contains("role:SERVICE_READ_WRITE_ALL") or contains("role:CLIENT_SERVICES") or contains("role:BIDS") or contains("role:MARKETPLACE"))]' /tmp/final_tuples.json
fi

echo ""
echo "=========================================="
echo "Reset Complete!"
echo "=========================================="
echo "Deleted:  $TUPLE_COUNT tuples"
echo "Imported: $FINAL_COUNT tuples"
echo "Backup:   $BACKUP_FILE"
echo ""
echo "Next step: Run tests"
echo "  fga model test --tests tests/tests-live.yaml --store-id \$FGA_STORE_ID"

# Cleanup
rm -f /tmp/delete_payload.json /tmp/batch_delete.json /tmp/final_tuples.json
