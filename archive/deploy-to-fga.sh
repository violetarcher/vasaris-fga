#!/bin/bash

# ==============================================================================
# Deploy CIS Permissions Model to FGA Store
# ==============================================================================
# This script deploys the authorization model and loads all tuples
# ==============================================================================

set -e  # Exit on error

echo "🚀 Deploying CIS Permissions Model to FGA"
echo "=========================================="
echo ""

# Load environment variables
if [ -f .env ]; then
    source .env
    echo "✓ Loaded credentials from .env"
else
    echo "❌ .env file not found. Copy .env.example to .env and add your credentials."
    exit 1
fi

# Check if FGA_STORE_ID is set
if [ -z "$FGA_STORE_ID" ]; then
    echo "❌ FGA_STORE_ID not set in .env file"
    exit 1
fi

echo "📍 Using store: $FGA_STORE_ID"
echo ""

# Step 1: Deploy the model
echo "📝 Step 1: Deploying authorization model..."
fga model write --store-id "$FGA_STORE_ID" --file authorization-model.fga
echo "✅ Model deployed successfully!"
echo ""

# Step 2: Load tuples
echo "📦 Step 2: Loading tuples..."

echo "  → Loading users..."
fga tuple write --store-id "$FGA_STORE_ID" --file tuples/users.yaml

echo "  → Loading parties..."
fga tuple write --store-id "$FGA_STORE_ID" --file tuples/parties.yaml

echo "  → Loading ownership relations..."
fga tuple write --store-id "$FGA_STORE_ID" --file tuples/ownership.yaml

echo "  → Loading field permissions..."
fga tuple write --store-id "$FGA_STORE_ID" --file tuples/field-permissions.yaml

echo "✅ All tuples loaded successfully!"
echo ""

# Step 3: Verify deployment
echo "🔍 Step 3: Verifying deployment..."

echo "  → Testing: Can BUSINESS_GETTER Alice read acme-corp?"
RESULT=$(fga query check --store-id "$FGA_STORE_ID" user:alice@example.com can_read party:acme-corp 2>&1)
if echo "$RESULT" | grep -q "yes"; then
    echo "    ✅ YES (correct)"
else
    echo "    ❌ NO (expected YES)"
fi

echo "  → Testing: Can BUSINESS_GETTER Alice read sensitive fields?"
RESULT=$(fga query check --store-id "$FGA_STORE_ID" user:alice@example.com can_read party_sensitive_fields:acme-corp-sensitive 2>&1)
if echo "$RESULT" | grep -q "no"; then
    echo "    ✅ NO (correct)"
else
    echo "    ❌ YES (expected NO)"
fi

echo "  → Testing: Can Customer Bob read their party?"
RESULT=$(fga query check --store-id "$FGA_STORE_ID" customer:12345 can_read party:12345 2>&1)
if echo "$RESULT" | grep -q "yes"; then
    echo "    ✅ YES (correct)"
else
    echo "    ❌ NO (expected YES)"
fi

echo "  → Testing: Can Customer Bob read another party?"
RESULT=$(fga query check --store-id "$FGA_STORE_ID" customer:12345 can_read party:acme-corp 2>&1)
if echo "$RESULT" | grep -q "no"; then
    echo "    ✅ NO (correct)"
else
    echo "    ❌ YES (expected NO)"
fi

echo ""
echo "✅ Deployment Complete!"
echo ""
echo "Next steps:"
echo "  1. Open https://dashboard.fga.dev"
echo "  2. Go to your store: $FGA_STORE_ID"
echo "  3. Try the test assertions in dashboard-test-assertions.md"
echo ""
