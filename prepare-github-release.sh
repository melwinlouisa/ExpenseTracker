#!/bin/bash

echo "📦 Preparing GitHub Release Files for ExpenseTracker v1.0.0"
echo ""

# Create release directory
mkdir -p github-release
cd github-release

echo "📋 Copying distribution files..."

# Copy the main distribution files
cp ../dist/ExpenseTracker-1.0.0-arm64.dmg .
cp ../dist/ExpenseTracker-1.0.0.dmg .
cp ../dist/ExpenseTracker-1.0.0-arm64-mac.zip .
cp ../dist/ExpenseTracker-1.0.0-mac.zip .

# Copy documentation
cp ../RELEASE-v1.0.0.md .
cp ../INSTALLATION-INSTRUCTIONS.md .
cp ../README.md . 2>/dev/null || echo "README.md not found - will use RELEASE-v1.0.0.md"

echo ""
echo "✅ GitHub Release Package Ready!"
echo ""
echo "📁 Files in github-release/ folder:"
ls -lh
echo ""
echo "🚀 Next Steps:"
echo ""
echo "1. Create a new repository on GitHub:"
echo "   - Go to https://github.com/new"
echo "   - Name: ExpenseTracker"
echo "   - Make it Public"
echo ""
echo "2. Push your code:"
echo "   git remote add origin https://github.com/YOUR_USERNAME/ExpenseTracker.git"
echo "   git branch -M main"
echo "   git push -u origin main"
echo ""
echo "3. Create a Release:"
echo "   - Go to your repo → Releases → Create a new release"
echo "   - Tag version: v1.0.0"
echo "   - Release title: ExpenseTracker v1.0.0 - Production Release"
echo "   - Description: Copy content from RELEASE-v1.0.0.md"
echo "   - Upload files from this github-release/ folder"
echo ""
echo "4. Files to upload:"
echo "   ✅ ExpenseTracker-1.0.0-arm64.dmg (Apple Silicon)"
echo "   ✅ ExpenseTracker-1.0.0.dmg (Intel)"
echo "   ✅ ExpenseTracker-1.0.0-arm64-mac.zip (Apple Silicon ZIP)"
echo "   ✅ ExpenseTracker-1.0.0-mac.zip (Intel ZIP)"
echo ""
echo "🎉 Your ExpenseTracker will then be ready for the world!"
echo ""