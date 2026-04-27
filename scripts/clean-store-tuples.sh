#!/bin/bash

# clean-store-tuples.sh
# Deletes all tuples with uppercase role names from the FGA store
# This script removes tuples where the role object contains uppercase characters (BUSINESS_GETTER, SUPER_ADMIN, etc.)
#
# Prerequisites:
#   - fga CLI installed and available in PATH
#   - FGA_STORE_ID environment variable set
#   - FGA_API_URL environment variable set (or use fga config)
#   - Proper authentication configured
#
# Usage:
#   FGA_STORE_ID=<store-id> ./clean-store-tuples.sh
#   or with explicit parameters:
#   ./clean-store-tuples.sh <store-id> <api-url>
#
# Example:
#   FGA_STORE_ID=01ARZ3NDEKTSV4RRFFQ69G5FAV ./clean-store-tuples.sh

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(dirname "$SCRIPT_DIR")"

# Parse command line arguments or use environment variables
STORE_ID="${1:-$FGA_STORE_ID}"
API_URL="${2:-$FGA_API_URL}"

if [ -z "$STORE_ID" ]; then
    echo "ERROR: Store ID not provided"
    echo "Usage: FGA_STORE_ID=<store-id> ./clean-store-tuples.sh"
    echo "   or: ./clean-store-tuples.sh <store-id> [api-url]"
    exit 1
fi

# Check if fga CLI is available
if ! command -v fga &> /dev/null; then
    echo "ERROR: fga CLI not found in PATH"
    echo "Install FGA CLI from: https://openfga.dev/docs/getting-started/install-sdk"
    exit 1
fi

echo "Cleaning store tuples..."
echo "  Store ID: $STORE_ID"

# Get authorization model from the store
echo "Fetching current authorization model..."
if [ -n "$API_URL" ]; then
    FGA_API_URL="$API_URL" fga model get --store-id "$STORE_ID" > /dev/null 2>&1 || true
fi

# Create a temporary Python script to read tuples and delete uppercase role tuples
python3 << 'PYTHON_EOF'
import subprocess
import json
import re
import sys

store_id = sys.argv[1]
api_url = sys.argv[2] if len(sys.argv) > 2 else None

# Build the fga command
fga_cmd_base = ["fga", "tuple", "read"]
if api_url:
    fga_cmd_base.extend(["--api-url", api_url])

# Read all tuples from the store
print("Reading tuples from store...")
try:
    result = subprocess.run(
        fga_cmd_base + ["--store-id", store_id],
        capture_output=True,
        text=True,
        check=False
    )

    if result.returncode != 0:
        print(f"ERROR: Failed to read tuples: {result.stderr}")
        sys.exit(1)

    tuples_output = result.stdout
    # Parse the tuples (format: object#relation@user)
    tuples = [line.strip() for line in tuples_output.strip().split('\n') if line.strip()]

except Exception as e:
    print(f"ERROR: Failed to read tuples: {e}")
    sys.exit(1)

# Find uppercase role tuples to delete
uppercase_role_pattern = re.compile(r'role:[A-Z_]+#assignee')
uppercase_tuples = []

for tuple_str in tuples:
    if uppercase_role_pattern.search(tuple_str):
        uppercase_tuples.append(tuple_str)

if not uppercase_tuples:
    print("No uppercase role tuples found to delete.")
    sys.exit(0)

print(f"Found {len(uppercase_tuples)} uppercase role tuple(s) to delete:")
for tuple_str in uppercase_tuples:
    print(f"  - {tuple_str}")

# Ask for confirmation
response = input(f"\nDelete these {len(uppercase_tuples)} tuple(s)? (yes/no): ").strip().lower()

if response not in ['yes', 'y']:
    print("Cancelled.")
    sys.exit(0)

# Delete each uppercase role tuple
deleted = 0
failed = 0

for tuple_str in uppercase_tuples:
    try:
        delete_cmd = ["fga", "tuple", "delete"]
        if api_url:
            delete_cmd.extend(["--api-url", api_url])

        result = subprocess.run(
            delete_cmd + ["--store-id", store_id, tuple_str],
            capture_output=True,
            text=True,
            check=False
        )

        if result.returncode == 0:
            print(f"  Deleted: {tuple_str}")
            deleted += 1
        else:
            print(f"  FAILED: {tuple_str} - {result.stderr}")
            failed += 1
    except Exception as e:
        print(f"  ERROR: {tuple_str} - {e}")
        failed += 1

print(f"\nCleanup complete: {deleted} deleted, {failed} failed")

if failed > 0:
    sys.exit(1)

PYTHON_EOF

"$@" "$STORE_ID" "$API_URL"

if [ $? -eq 0 ]; then
    echo "Store cleanup completed successfully!"
else
    echo "ERROR: Store cleanup failed or was cancelled"
    exit 1
fi
