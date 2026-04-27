#!/bin/bash
# Sync tuples from data/tuples.json to tests/tests.yaml
# Pure bash + jq implementation (no Python required)

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"

TUPLES_JSON="$PROJECT_ROOT/data/tuples.json"
TESTS_YAML="$PROJECT_ROOT/tests/tests.yaml"
BACKUP_FILE="$TESTS_YAML.backup"

if [ ! -f "$TUPLES_JSON" ]; then
    echo "ERROR: $TUPLES_JSON not found"
    exit 1
fi

if [ ! -f "$TESTS_YAML" ]; then
    echo "ERROR: $TESTS_YAML not found"
    exit 1
fi

echo "Syncing tuples from JSON to YAML..."
echo "  Source: $TUPLES_JSON"
echo "  Target: $TESTS_YAML"

# Backup
cp "$TESTS_YAML" "$BACKUP_FILE"
echo "  Backup: $BACKUP_FILE"

# Count tuples
TUPLE_COUNT=$(jq '.tuples | length' "$TUPLES_JSON")
echo "  Found: $TUPLE_COUNT tuples"

# Extract tests section (everything from "tests:" onward)
sed -n '/^tests:/,$p' "$TESTS_YAML" > /tmp/tests_section.txt

# Rebuild tests.yaml with new tuples
cat > "$TESTS_YAML" <<'EOF'
name: CIS Permissions POC - Full Test Suite
model_file: authorization-model.fga
tuples:
EOF

# Convert JSON to YAML tuples
jq -r '.tuples[] | "  - user: \(.key.user)\n    relation: \(.key.relation)\n    object: \(.key.object)"' "$TUPLES_JSON" >> "$TESTS_YAML"

echo "" >> "$TESTS_YAML"
cat /tmp/tests_section.txt >> "$TESTS_YAML"

rm -f /tmp/tests_section.txt

echo "✅ Synced $TUPLE_COUNT tuples to tests.yaml"
