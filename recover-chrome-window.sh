#!/bin/bash

echo "🔍 Chrome Window Recovery Script"
echo "==============================="

# Check if Chrome debug process is running
if ! lsof -i :9222 >/dev/null 2>&1; then
    echo "❌ Chrome debug session not found. Starting new one..."
    
    # Start Chrome with debug mode
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" \
      --remote-debugging-port=9222 \
      --user-data-dir="$HOME/chrome-ford-debug" \
      --no-first-run \
      --disable-default-apps \
      --start-maximized \
      --new-window \
      "https://splunkcn.ford.com.cn:8000/en-US/app/app_cnccd/dashboards" &
    
    echo "Chrome started with PID: $!"
    sleep 3
else
    echo "✅ Chrome debug session is running"
    
    # Try to bring Chrome to front using AppleScript
    osascript << 'EOF'
tell application "Google Chrome"
    activate
    set index of window 1 to 1
end tell
EOF
    
    # Alternative: Use open command to bring Chrome forward
    open -a "Google Chrome"
fi

echo ""
echo "🌐 Chrome Status:"
lsof -i :9222 | head -2

echo ""
echo "📋 If Chrome window is still not visible, try:"
echo "1. Press Cmd+Tab to switch to Chrome"
echo "2. Or manually click on Chrome icon in Dock"
echo "3. Navigate to: https://splunkcn.ford.com.cn:8000"

echo ""
echo "🔧 Test the connection:"
echo "echo '{\"jsonrpc\": \"2.0\", \"id\": 1, \"method\": \"tools/call\", \"params\": {\"name\": \"connect_to_chrome\", \"arguments\": {\"debugPort\": 9222}}}' | node dist/chrome-automation-server.js"
