#!/bin/bash

# Expense Tracker Launcher
# Double-click this file to start the app

# Get the directory where this script is located
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

echo "🚀 Starting Expense Tracker..."
echo "📁 Working directory: $SCRIPT_DIR"

# Change to the app directory
cd "$SCRIPT_DIR"

# Check if node_modules exists
if [ ! -d "node_modules" ]; then
    echo "❌ Dependencies not found. Installing..."
    npm install
fi

# Start the application
echo "💰 Launching Expense Tracker..."
npm start