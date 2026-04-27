#!/bin/bash

# deploy-clean-tuples.sh
# Imports clean tuples from data/tuples.json into the FGA store
# This script uses the fga CLI to write tuples to the store from the JSON file
#
# Prerequisites:
#   - fga CLI installed and available in PATH
#   - FGA_STORE_ID environment variable set
#   - FGA_API_URL environment variable set (or use fga config)
#   - Proper authentication configured
#   - Authorization model already deployed to the store
#
# Usage:
#   FGA_STORE_ID=<store-id> ./deploy-clean-tuples.sh
#   or with explicit parameters:
#   ./deploy-clean-tuples.sh <store-id> <api-url>
#
# Example:
#   FGA_STORE_ID=01ARZ3NDEKTSV4RRFFQ69G5FAV ./deploy-clean-tuples.sh

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(dirname "$SCRIPT_DIR")"
TUPLES_JSON="$PROJECT_ROOT/data/tuples.json"

if [ ! -f "$TUPLES_JSON" ]; then
    echo "ERROR: Tuples file not found: $TUPLES_JSON"
    exit 1
fi

# Parse command line arguments or use environment variables
STORE_ID="${1:-$FGA_STORE_ID}"
API_URL="${2:-$FGA_API_URL}"

if [ -z "$STORE_ID" ]; then
    echo "ERROR: Store ID not provided"
    echo "Usage: FGA_STORE_ID=<store-id> ./deploy-clean-tuples.sh"
    echo "   or: ./deploy-clean-tuples.sh <store-id> [api-url]"
    exit 1
fi

# Check if fga CLI is available
if ! command -v fga &> /dev/null; then
    echo "ERROR: fga CLI not found in PATH"
    echo "Install FGA CLI from: https://openfga.dev/docs/getting-started/install-sdk"
    exit 1
fi

echo "Deploying clean tuples to store..."
echo "  Store ID: $STORE_ID"
echo "  Tuples source: $TUPLES_JSON"

# Create a temporary Python script to read and write tuples
python3 << 'PYTHON_EOF'
import json
import subprocess
import sys

tuples_json_path = sys.argv[1]
store_id = sys.argv[2]
api_url = sys.argv[3] if len(sys.argv) > 3 and sys.argv[3] else None

# Read tuples from JSON
try:
    with open(tuples_json_path, 'r') as f:
        data = json.load(f)
        tuples = data.get('tuples', [])
except Exception as e:
    print(f"ERROR: Failed to read tuples JSON: {e}")
    sys.exit(1)

if not tuples:
    print("ERROR: No tuples found in JSON file")
    sys.exit(1)

print(f"Found {len(tuples)} tuples to deploy...")

# Convert FGA CLI JSON format to tuple strings (object#relation@user)
tuple_strings = []
for item in tuples:
    key = item.get('key', {})
    obj = key.get('object')
    rel = key.get('relation')
    user = key.get('user')

    if not all([obj, rel, user]):
        print(f"WARNING: Skipping invalid tuple: {item}")
        continue

    # FGA tuple format: object#relation@user
    tuple_str = f"{obj}#{rel}@{user}"
    tuple_strings.append(tuple_str)

print(f"Deploying {len(tuple_strings)} tuples...")

# Write tuples to store
deployed = 0
failed = 0

for tuple_str in tuple_strings:
    try:
        write_cmd = ["fga", "tuple", "write"]
        if api_url:
            write_cmd.extend(["--api-url", api_url])

        result = subprocess.run(
            write_cmd + ["--store-id", store_id, tuple_str],
            capture_output=True,
            text=True,
            check=False
        )

        if result.returncode == 0:
            deployed += 1
            if deployed % 10 == 0:
                print(f"  Deployed {deployed}/{len(tuple_strings)}...")
        else:
            print(f"  FAILED: {tuple_str}")
            print(f"    Error: {result.stderr}")
            failed += 1
    except Exception as e:
        print(f"  ERROR: {tuple_str} - {e}")
        failed += 1

print(f"\nDeployment complete: {deployed} deployed, {failed} failed")

if failed > 0:
    print(f"WARNING: {failed} tuples failed to deploy")
    sys.exit(1)

print(f"SUCCESS: All {deployed} tuples deployed to store {store_id}")

PYTHON_EOF

"$@" "$TUPLES_JSON" "$STORE_ID" "$API_URL"

if [ $? -eq 0 ]; then
    echo "Tuple deployment completed successfully!"
else
    echo "ERROR: Tuple deployment failed"
    exit 1
fi
