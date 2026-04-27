#!/bin/bash

# sync-tests-to-live.sh
# Promotes test cases from tests/tests.yaml to tests/tests-live.yaml
# This script removes the tuples section and keeps only the tests for live store validation
#
# Usage: ./sync-tests-to-live.sh
# Prerequisites: Python 3, PyYAML

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(dirname "$SCRIPT_DIR")"
TESTS_YAML="$PROJECT_ROOT/tests/tests.yaml"
TESTS_LIVE_YAML="$PROJECT_ROOT/tests/tests-live.yaml"

if [ ! -f "$TESTS_YAML" ]; then
    echo "ERROR: Tests file not found: $TESTS_YAML"
    exit 1
fi

echo "Promoting tests from $TESTS_YAML to $TESTS_LIVE_YAML..."

# Create a temporary Python script to extract tests without tuples
python3 << 'EOF'
import yaml
import sys
from datetime import datetime

tests_yaml_path = sys.argv[1]
tests_live_yaml_path = sys.argv[2]

# Read the tests YAML file
with open(tests_yaml_path, 'r') as f:
    tests_data = yaml.safe_load(f)

# Create the live version without tuples
live_data = {
    'name': tests_data.get('name', ''),
    'model_file': tests_data.get('model_file', ''),
}

# Add a comment about the live file
live_data_with_comment = {
    '_comment': 'NOTE: This file contains ONLY tests and NO tuples section. It is designed to run against an existing live FGA store with tuples already loaded. Use this file when testing against a deployed environment.',
    'name': tests_data.get('name', ''),
    'model_file': tests_data.get('model_file', ''),
    'tests': tests_data.get('tests', [])
}

# Build output structure preserving order and comments
output = f"""name: {live_data_with_comment['name']} - Live Store Tests
model_file: {live_data_with_comment['model_file']}
# NOTE: This file contains ONLY tests and NO tuples section.
# It is designed to run against an existing live FGA store with tuples already loaded.
# Use this file when testing against a deployed environment.

tests:
"""

# Write tests section
for test in live_data_with_comment['tests']:
    # Use yaml.dump for each test and format properly
    test_yaml = yaml.dump([test], default_flow_style=False, sort_keys=False, allow_unicode=True)
    # Indent the test and remove the leading "- "
    lines = test_yaml.strip().split('\n')
    for line in lines:
        output += "  " + line + "\n"

# Write to file
with open(tests_live_yaml_path, 'w') as f:
    f.write(output)

print(f"SUCCESS: Promoted {len(live_data_with_comment['tests'])} test cases to {tests_live_yaml_path}")

EOF

"$@" "$TESTS_YAML" "$TESTS_LIVE_YAML"

if [ $? -eq 0 ]; then
    echo "Promotion completed successfully!"
    echo "  Source: $TESTS_YAML (with tuples)"
    echo "  Target: $TESTS_LIVE_YAML (tests only)"
else
    echo "ERROR: Promotion failed"
    exit 1
fi
