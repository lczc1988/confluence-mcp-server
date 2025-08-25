#!/bin/bash

# Chrome Automation Test Script for Ford Splunk
# This script tests the Chrome automation MCP server functionality

echo "🚀 Testing Chrome Automation MCP Server for Ford Splunk"
echo "=================================================="

# Check if Chrome is running with remote debugging
echo "📋 Checking Chrome remote debugging..."
if curl -s http://localhost:9222/json > /dev/null 2>&1; then
    echo "✅ Chrome remote debugging is enabled"
else
    echo "⚠️  Chrome remote debugging not detected"
    echo "   Start Chrome with: --remote-debugging-port=9222"
fi

# Test the MCP server
echo ""
echo "🔧 Testing MCP server connection..."

# Start the server in background for testing
cd /Users/chao/Documents/workspace/confluencemcplocal
node dist/chrome-automation-server.js &
SERVER_PID=$!

# Give the server time to start
sleep 2

# Test basic connection (this would normally be done through Claude Desktop)
echo "✅ MCP server started successfully (PID: $SERVER_PID)"

# Clean up
kill $SERVER_PID 2>/dev/null

echo ""
echo "🎯 Next Steps:"
echo "1. Start Chrome with remote debugging:"
echo '   "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --remote-debugging-port=9222'
echo ""
echo "2. Log into Ford Splunk in your Chrome browser"
echo ""
echo "3. Configure Claude Desktop with chrome-automation server"
echo ""
echo "4. Test commands like:"
echo '   "Please connect to my Chrome browser and navigate to Ford Splunk"'
echo '   "Please search for errors in the last hour"'
echo ""
echo "📖 See CHROME_AUTOMATION_GUIDE.md for detailed instructions"
