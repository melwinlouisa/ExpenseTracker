#!/bin/bash

APP_NAME="Expense Tracker"
APP_DIR="${APP_NAME}.app"

echo "Creating macOS app bundle for ${APP_NAME}..."

# Remove existing app if it exists
rm -rf "${APP_DIR}"

# Create app bundle structure
mkdir -p "${APP_DIR}/Contents/MacOS"
mkdir -p "${APP_DIR}/Contents/Resources"
mkdir -p "${APP_DIR}/Contents/Frameworks"

# Copy application files
cp -r src "${APP_DIR}/Contents/Resources/"
cp -r node_modules "${APP_DIR}/Contents/Resources/"
cp package.json "${APP_DIR}/Contents/Resources/"

# Create Info.plist
cat > "${APP_DIR}/Contents/Info.plist" << 'EOF'
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
    <key>CFBundleDisplayName</key>
    <string>Expense Tracker</string>
    <key>CFBundleExecutable</key>
    <string>Expense Tracker</string>
    <key>CFBundleIdentifier</key>
    <string>com.expensetracker.app</string>
    <key>CFBundleName</key>
    <string>Expense Tracker</string>
    <key>CFBundleVersion</key>
    <string>1.0.0</string>
    <key>CFBundleShortVersionString</key>
    <string>1.0.0</string>
    <key>CFBundlePackageType</key>
    <string>APPL</string>
    <key>CFBundleSignature</key>
    <string>????</string>
    <key>LSMinimumSystemVersion</key>
    <string>10.13.0</string>
    <key>NSHighResolutionCapable</key>
    <true/>
</dict>
</plist>
EOF

# Create the main executable script
cat > "${APP_DIR}/Contents/MacOS/Expense Tracker" << 'EOF'
#!/bin/bash

# Get the directory where this script is located
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
RESOURCES_DIR="${SCRIPT_DIR}/../Resources"

# Change to the resources directory
cd "${RESOURCES_DIR}"

# Check if electron exists
if [ ! -f "node_modules/.bin/electron" ]; then
    echo "Error: Electron not found in node_modules"
    exit 1
fi

# Launch the electron app
exec "./node_modules/.bin/electron" "."
EOF

# Make the executable script actually executable
chmod +x "${APP_DIR}/Contents/MacOS/Expense Tracker"

echo "✅ App bundle created successfully!"
echo "📱 You can now:"
echo "   1. Double-click '${APP_DIR}' to launch"
echo "   2. Drag it to Applications folder"
echo "   3. Add to Dock for easy access"

# Test if the app can be launched
echo ""
echo "🧪 Testing app launch..."
open "${APP_DIR}"