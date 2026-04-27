#!/bin/bash
# Extract tuples from store.fga.yaml and convert to JSON format for FGA CLI

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"

INPUT_FILE="$PROJECT_ROOT/store.fga.yaml"
OUTPUT_FILE="$PROJECT_ROOT/data/tuples.json"

echo "Extracting tuples from $INPUT_FILE..."

# Create JSON structure
cat > "$OUTPUT_FILE" <<'EOF'
{
  "tuples": [
EOF

# Extract tuples section and convert YAML to JSON
python3 <<'PYTHON_SCRIPT'
import yaml
import json
import sys

with open("store.fga.yaml", 'r') as f:
    data = yaml.safe_load(f)

tuples = data.get('tuples', [])

# Convert YAML tuples to FGA JSON format
json_tuples = []
for tuple in tuples:
    json_tuple = {
        "key": {
            "object": tuple['object'],
            "relation": tuple['relation'],
            "user": tuple['user']
        }
    }
    json_tuples.append(json_tuple)

# Write JSON array (without outer braces, we'll add that in bash)
for i, t in enumerate(json_tuples):
    print(json.dumps(t, indent=4), end='')
    if i < len(json_tuples) - 1:
        print(',')
    else:
        print()
PYTHON_SCRIPT

# Close JSON structure
cat >> "$OUTPUT_FILE" <<'EOF'
  ]
}
EOF

echo "✅ Extracted $(python3 -c "import yaml; print(len(yaml.safe_load(open('store.fga.yaml'))['tuples']))" ) tuples to $OUTPUT_FILE"
