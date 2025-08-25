#!/bin/bash

# Start Chrome with remote debugging for Ford Splunk automation
# This allows our MCP server to connect to and control Chrome

echo "🚀 Starting Chrome with Remote Debugging for Ford Splunk Automation"
echo "=================================================================="

# Create a separate Chrome profile for debugging to avoid interfering with your main Chrome
CHROME_DEBUG_PROFILE="$HOME/chrome-ford-splunk-debug"
mkdir -p "$CHROME_DEBUG_PROFILE"

# Check if Chrome is already running on debug port
if lsof -i :9222 >/dev/null 2>&1; then
    echo "⚠️  Chrome is already running with remote debugging on port 9222"
    echo "   You can connect to it directly, or kill the process and restart"
    echo ""
    echo "To kill existing Chrome debug session:"
    echo "   pkill -f 'remote-debugging-port=9222'"
    echo ""
    exit 1
fi

echo "📂 Using Chrome profile: $CHROME_DEBUG_PROFILE"
echo "🌐 Remote debugging port: 9222"
echo "🔗 Ford Splunk URL: https://splunkcn.ford.com.cn:8000"
echo ""

# Start Chrome with debugging enabled
echo "Starting Chrome..."
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" \
    --remote-debugging-port=9222 \
    --user-data-dir="$CHROME_DEBUG_PROFILE" \
    --no-first-run \
    --no-default-browser-check \
    --disable-default-apps \
    --disable-popup-blocking \
    --start-maximized \
    "https://splunkcn.ford.com.cn:8000/en-US/app/app_cnccd/dashboards" &

CHROME_PID=$!
echo "✅ Chrome started with PID: $CHROME_PID"
echo ""
echo "🔧 Chrome is now ready for automation!"
echo "   • Remote debugging: http://localhost:9222"
echo "   • Ford Splunk will open automatically"
echo "   • You can now use the MCP Chrome automation tools"
echo ""
echo "📋 Next steps:"
echo "   1. Log in to Ford Splunk in the new Chrome window"
echo "   2. Run: ./test-chrome-with-splunk.sh"
echo "   3. Use MCP tools to automate queries"
echo ""
echo "To stop Chrome debug session:"
echo "   kill $CHROME_PID"
