#!/bin/bash

# Simple Expense Tracker Launcher
echo "🚀 Starting Expense Tracker..."

# Get script directory
DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$DIR"

# Launch the app
npm start