#!/bin/bash

# ==============================================================================
# Load Demo Data Script
# ==============================================================================
# This script loads all demo tuples into the FGA store.
# Usage: ./load-demo-data.sh
# ==============================================================================

set -e  # Exit on error

# Check if FGA CLI is installed
if ! command -v fga &> /dev/null; then
    echo "❌ FGA CLI not found. Please install it first:"
    echo "   brew install fga-cli"
    echo "   or download from https://github.com/openfga/cli/releases"
    exit 1
fi

# Check if .env file exists
if [ ! -f "../../.env" ]; then
    echo "❌ .env file not found. Please create it from .env.example"
    exit 1
fi

# Load environment variables
source ../../.env

# Check if FGA_STORE_ID is set
if [ -z "$FGA_STORE_ID" ]; then
    echo "❌ FGA_STORE_ID not set in .env file"
    exit 1
fi

echo "🚀 Loading demo data to FGA store: $FGA_STORE_ID"
echo ""

# Load the demo tuples
echo "📦 Loading demo tuples..."
fga tuple write --store-id "$FGA_STORE_ID" --file demo-tuples.yaml

echo ""
echo "✅ Demo data loaded successfully!"
echo ""
echo "Next steps:"
echo "1. Run the demo app: cd .. && npm run dev"
echo "2. Open http://localhost:3000"
echo "3. Select a persona to explore permissions"
