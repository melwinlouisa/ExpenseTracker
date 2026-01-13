#!/bin/bash

echo "🎨 Creating ExpenseTracker Icons..."

# Check if we have the tools we need
if ! command -v sips &> /dev/null; then
    echo "❌ sips command not found. Using alternative approach..."
    
    # Create a simple HTML file to generate PNG from SVG
    cat > temp-icon-generator.html << 'EOF'
<!DOCTYPE html>
<html>
<head>
    <title>Icon Generator</title>
</head>
<body>
    <canvas id="canvas" width="512" height="512"></canvas>
    <script>
        const canvas = document.getElementById('canvas');
        const ctx = canvas.getContext('2d');
        
        // Create gradient
        const gradient = ctx.createLinearGradient(0, 0, 512, 512);
        gradient.addColorStop(0, '#667eea');
        gradient.addColorStop(1, '#764ba2');
        
        // Draw background circle
        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.arc(256, 256, 240, 0, 2 * Math.PI);
        ctx.fill();
        
        // Draw border
        ctx.strokeStyle = '#2c3e50';
        ctx.lineWidth = 8;
        ctx.stroke();
        
        // Draw dollar sign
        ctx.fillStyle = 'white';
        ctx.font = 'bold 200px Arial';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('$', 256, 280);
        
        // Draw chart lines
        ctx.strokeStyle = 'white';
        ctx.lineWidth = 6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(120, 180);
        ctx.lineTo(180, 160);
        ctx.lineTo(240, 140);
        ctx.lineTo(300, 120);
        ctx.lineTo(380, 100);
        ctx.stroke();
        
        // Draw data points
        ctx.fillStyle = 'white';
        [180, 240, 300, 380].forEach((x, i) => {
            const y = [160, 140, 120, 100][i];
            ctx.beginPath();
            ctx.arc(x, y, 8, 0, 2 * Math.PI);
            ctx.fill();
        });
        
        // Convert to data URL and download
        const dataURL = canvas.toDataURL('image/png');
        console.log('Icon generated successfully');
    </script>
</body>
</html>
EOF

    echo "📝 Created HTML icon generator. Please open temp-icon-generator.html in a browser to generate the icon."
    echo "   Then save the canvas as icon.png in the assets folder."
    
else
    echo "✅ Using sips to convert SVG to PNG..."
    
    # Convert SVG to PNG using sips (if available)
    if [ -f "assets/logo.svg" ]; then
        sips -s format png assets/logo.svg --out assets/icon.png
        echo "✅ Created icon.png"
        
        # Create different sizes for macOS
        sips -z 16 16 assets/icon.png --out assets/icon-16.png
        sips -z 32 32 assets/icon.png --out assets/icon-32.png
        sips -z 128 128 assets/icon.png --out assets/icon-128.png
        sips -z 256 256 assets/icon.png --out assets/icon-256.png
        sips -z 512 512 assets/icon.png --out assets/icon-512.png
        
        echo "✅ Created all icon sizes"
    else
        echo "❌ logo.svg not found"
    fi
fi

echo "🎨 Icon creation process complete!"
EOF

chmod +x create-icons.sh