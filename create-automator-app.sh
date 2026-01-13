#!/bin/bash

echo "Creating Automator-based launcher..."

# Get current directory
CURRENT_DIR="$(pwd)"

# Create AppleScript that will launch the app
cat > launch-expense-tracker.scpt << EOF
tell application "Terminal"
    do script "cd '$CURRENT_DIR' && npm start"
    activate
end tell
EOF

echo "✅ Created AppleScript launcher"
echo ""
echo "🎯 To create a clickable app:"
echo "1. Open Automator (Applications > Automator)"
echo "2. Choose 'Application' as document type"
echo "3. Add 'Run Shell Script' action"
echo "4. Paste this command:"
echo "   cd '$CURRENT_DIR' && npm start"
echo "5. Save as 'Expense Tracker' in Applications"
echo ""
echo "Or simply double-click 'Expense-Tracker-Launcher.command' to start the app!"