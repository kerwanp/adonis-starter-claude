#!/usr/bin/env bash

# This hook runs after files are edited to automatically lint and format them

# Get the input from Claude Code
INPUT=$(cat)

# Extract the file path from the JSON input
FILE_PATH=$(echo "$INPUT" | grep -o '"file_path":"[^"]*"' | cut -d'"' -f4)

# Check if file path was extracted
if [ -z "$FILE_PATH" ]; then
    echo "Could not extract file path from input" >&2
    exit 0  # Don't block, just skip
fi

# Only process TypeScript, JavaScript, and JSX/TSX files
if [[ "$FILE_PATH" =~ \.(ts|tsx|js|jsx)$ ]]; then
    echo "Running linter and formatter on $FILE_PATH..." >&2
    
    # Run ESLint with auto-fix
    yarn eslint --fix "$FILE_PATH" 2>&1 | head -20 >&2
    
    # Run Prettier to format
    yarn prettier --write "$FILE_PATH" 2>&1 | head -10 >&2
    
    echo "Linting and formatting completed for $FILE_PATH" >&2
fi

# Always exit 0 to not block the operation
exit 0