#!/bin/bash

echo "🛠️  Setting up SQLite tools for Expense Tracker"
echo "================================================"

DB_PATH="$HOME/Library/Application Support/expense-tracker/expenses.db"

# Check if database exists
if [ ! -f "$DB_PATH" ]; then
    echo "⚠️  Database not found. Run your Expense Tracker app first!"
    echo "Expected location: $DB_PATH"
    exit 1
fi

echo "✅ Database found at: $DB_PATH"
echo

# Install GUI tools via Homebrew
echo "📦 Installing GUI tools..."
echo "1. Installing DB Browser for SQLite..."
brew install --cask db-browser-for-sqlite 2>/dev/null && echo "   ✅ DB Browser installed" || echo "   ⚠️  DB Browser installation failed or already installed"

echo "2. Installing Beekeeper Studio..."
brew install --cask beekeeper-studio 2>/dev/null && echo "   ✅ Beekeeper Studio installed" || echo "   ⚠️  Beekeeper Studio installation failed or already installed"

echo "3. Installing DBeaver Community..."
brew install --cask dbeaver-community 2>/dev/null && echo "   ✅ DBeaver installed" || echo "   ⚠️  DBeaver installation failed or already installed"

# Install Python tools
echo
echo "🐍 Installing Python tools..."
echo "4. Installing sqlite-web..."
pip3 install sqlite-web 2>/dev/null && echo "   ✅ sqlite-web installed" || echo "   ⚠️  sqlite-web installation failed"

echo "5. Installing sqlite-utils..."
pip3 install sqlite-utils 2>/dev/null && echo "   ✅ sqlite-utils installed" || echo "   ⚠️  sqlite-utils installation failed"

echo "6. Installing litecli..."
pip3 install litecli 2>/dev/null && echo "   ✅ litecli installed" || echo "   ⚠️  litecli installation failed"

echo
echo "🎉 Setup complete! Here's how to use each tool:"
echo
echo "GUI Tools:"
echo "  • DB Browser: Open app, then File > Open Database"
echo "  • Beekeeper Studio: Open app, connect to SQLite file"
echo "  • DBeaver: Open app, create new SQLite connection"
echo
echo "Web Tools:"
echo "  • sqlite_web \"$DB_PATH\" (then visit http://localhost:8080)"
echo
echo "Command Line:"
echo "  • sqlite3 \"$DB_PATH\""
echo "  • litecli \"$DB_PATH\""
echo "  • sqlite-utils tables \"$DB_PATH\""
echo
echo "Quick Commands:"
echo "  • View all expenses: sqlite-utils query \"$DB_PATH\" \"SELECT * FROM expenses LIMIT 10\" --table"
echo "  • Export to CSV: sqlite-utils query \"$DB_PATH\" \"SELECT * FROM expenses\" --csv > expenses.csv"
echo
echo "🔗 Database location: $DB_PATH"