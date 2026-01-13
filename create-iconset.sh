#!/bin/bash

echo "🎨 Creating macOS iconset..."

# Create iconset directory
mkdir -p assets/icon.iconset

# Copy files with proper naming
cp assets/icon-16.png assets/icon.iconset/icon_16x16.png
cp assets/icon-32.png assets/icon.iconset/icon_16x16@2x.png
cp assets/icon-32.png assets/icon.iconset/icon_32x32.png
cp assets/icon-128.png assets/icon.iconset/icon_32x32@2x.png
cp assets/icon-128.png assets/icon.iconset/icon_128x128.png
cp assets/icon-256.png assets/icon.iconset/icon_128x128@2x.png
cp assets/icon-256.png assets/icon.iconset/icon_256x256.png
cp assets/icon-512.png assets/icon.iconset/icon_256x256@2x.png
cp assets/icon-512.png assets/icon.iconset/icon_512x512.png

# Create .icns file
iconutil -c icns assets/icon.iconset -o assets/icon.icns

echo "✅ Created icon.icns for macOS"

# Clean up
rm -rf assets/icon.iconset

echo "🎨 macOS iconset creation complete!"