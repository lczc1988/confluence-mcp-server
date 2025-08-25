#!/bin/bash

echo "🚀 Ford Splunk Search Page - Chrome Setup"
echo "=========================================="

# Kill any existing Chrome debug sessions to start fresh
echo "🧹 Cleaning up existing Chrome debug sessions..."
pkill -f 'remote-debugging-port=9222' >/dev/null 2>&1
sleep 2

echo "🌐 Starting Chrome with Ford Splunk Search page..."

# Start Chrome directly to the search page
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" \
  --remote-debugging-port=9222 \
  --user-data-dir="$HOME/chrome-ford-search" \
  --no-first-run \
  --disable-default-apps \
  --start-maximized \
  --new-window \
  "https://splunkcn.ford.com.cn:8000/en-US/app/app_cnccd/search" &

CHROME_PID=$!
echo "✅ Chrome started with PID: $CHROME_PID"
echo "📍 Opening Ford Splunk Search page directly"
echo ""

# Wait for Chrome to start
echo "⏳ Waiting for Chrome to initialize..."
sleep 5

# Check if debug port is open
if lsof -i :9222 >/dev/null 2>&1; then
    echo "✅ Chrome debug port 9222 is open"
    echo ""
    
    # Test connection immediately
    echo "🔗 Testing connection to search page..."
    echo ""
    
    CONNECTION_TEST=$(echo '{"jsonrpc": "2.0", "id": 1, "method": "tools/call", "params": {"name": "connect_to_chrome", "arguments": {"debugPort": 9222}}}' | \
        timeout 10s node dist/chrome-automation-server.js 2>/dev/null)
    
    echo "Connection result:"
    echo "$CONNECTION_TEST" | tail -n 1 | jq . 2>/dev/null || echo "$CONNECTION_TEST" | tail -n 1
    echo ""
    
    echo "🎯 Ready for Splunk queries! Try this:"
    echo ""
    echo "echo '{\"jsonrpc\": \"2.0\", \"id\": 1, \"method\": \"tools/call\", \"params\": {\"name\": \"execute_splunk_search\", \"arguments\": {\"query\": \"search index=main | head 5\", \"waitForResults\": true, \"timeout\": 30}}}' | node dist/chrome-automation-server.js"
    echo ""
    echo "📋 Make sure to log in to Ford Splunk in the Chrome window first!"
    
else
    echo "❌ Failed to start Chrome debug port"
    echo "Chrome PID: $CHROME_PID"
fi
