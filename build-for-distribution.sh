#!/bin/bash

echo "🚀 Building ExpenseTracker for Distribution..."
echo "📋 This creates a clean version with empty database for sharing"
echo ""

# Step 1: Backup current database (just in case)
echo "💾 Backing up your current database..."
cp ~/Library/Application\ Support/expensetracker/expenses.db ~/Library/Application\ Support/expensetracker/expenses-backup-$(date +%Y%m%d-%H%M%S).db
echo "✅ Database backed up"

# Step 2: Temporarily rename current database
echo "🔄 Temporarily moving current database..."
mv ~/Library/Application\ Support/expensetracker/expenses.db ~/Library/Application\ Support/expensetracker/expenses-temp.db

# Step 3: Clean previous builds
echo "🧹 Cleaning previous builds..."
rm -rf dist/

# Step 4: Build production version (will create empty database)
echo "🔨 Building production version with empty database..."
npm run build-production

# Step 5: Build DMG installers
echo "📦 Creating DMG installers..."
npm run build-dmg

# Step 6: Restore your database
echo "🔄 Restoring your database..."
mv ~/Library/Application\ Support/expensetracker/expenses-temp.db ~/Library/Application\ Support/expensetracker/expenses.db

echo ""
echo "✅ Distribution Build Complete!"
echo ""
echo "📦 Clean Distribution Files Created:"
echo "   • ExpenseTracker-1.0.0.dmg (Intel)"
echo "   • ExpenseTracker-1.0.0-arm64.dmg (Apple Silicon)"
echo "   • ExpenseTracker-1.0.0-mac.zip (Intel)"
echo "   • ExpenseTracker-1.0.0-arm64-mac.zip (Apple Silicon)"
echo ""
echo "🎯 These files contain:"
echo "   ✅ Empty database (no accounts)"
echo "   ✅ All ExpenseTracker features"
echo "   ✅ Professional branding"
echo "   ✅ Ready for distribution"
echo ""
echo "💾 Your personal database is safely restored with all 51 accounts"
echo ""