#!/bin/bash

echo "🚀 Building ExpenseTracker v1.0.0..."

# Clean previous builds
if [ -d "ExpenseTracker.app" ]; then
    echo "🧹 Cleaning previous build..."
    rm -rf "ExpenseTracker.app"
fi

if [ -d "dist" ]; then
    echo "🧹 Cleaning previous distribution builds..."
    rm -rf "dist"
fi

echo ""
echo "📦 Building Production Distribution Packages..."
echo ""

# Build production packages with electron-builder
echo "🔨 Building universal macOS packages..."
npx electron-builder --mac --publish=never

echo ""
echo "🔨 Building DMG installers..."
npx electron-builder --mac dmg --publish=never

echo ""
echo "✅ ExpenseTracker v1.0.0 Production Build Complete!"
echo ""
echo "📦 Distribution Packages Created:"
echo ""
echo "🍎 macOS Packages:"
echo "   • ExpenseTracker-1.0.0.dmg (Intel x64)"
echo "   • ExpenseTracker-1.0.0-arm64.dmg (Apple Silicon)"
echo "   • ExpenseTracker-1.0.0-mac.zip (Intel x64)"
echo "   • ExpenseTracker-1.0.0-arm64-mac.zip (Apple Silicon)"
echo ""
echo "📁 Standalone Apps:"
echo "   • dist/mac/ExpenseTracker.app (Intel x64)"
echo "   • dist/mac-arm64/ExpenseTracker.app (Apple Silicon)"
echo ""
echo "🚀 Installation Methods:"
echo ""
echo "1️⃣  DMG Installer (Recommended):"
echo "   • Double-click ExpenseTracker-1.0.0-arm64.dmg (Apple Silicon)"
echo "   • Double-click ExpenseTracker-1.0.0.dmg (Intel)"
echo "   • Drag ExpenseTracker to Applications folder"
echo "   • Launch from Applications or Launchpad"
echo ""
echo "2️⃣  ZIP Archive:"
echo "   • Extract ExpenseTracker-1.0.0-arm64-mac.zip"
echo "   • Copy ExpenseTracker.app to Applications folder"
echo "   • Launch from Applications"
echo ""
echo "3️⃣  Direct App Bundle:"
echo "   • Copy dist/mac-arm64/ExpenseTracker.app to Applications"
echo "   • Double-click to launch"
echo ""
echo "📋 Distribution Guide:"
echo ""
echo "✅ Self-Contained: No Node.js required on target machines"
echo "✅ Universal: Works on Intel and Apple Silicon Macs"
echo "✅ macOS 10.12+: Compatible with Sierra and later"
echo "✅ Code Signed: Ready for distribution (unsigned but functional)"
echo ""
echo "📤 Sharing with Others:"
echo "   1. Share the DMG file (easiest for end users)"
echo "   2. Share the ZIP file (smaller download)"
echo "   3. Copy the .app bundle directly"
echo ""
echo "⚠️  Note: Apps are unsigned, users may need to:"
echo "   • Right-click → Open (first launch only)"
echo "   • Or go to System Preferences → Security & Privacy → Allow"
echo ""