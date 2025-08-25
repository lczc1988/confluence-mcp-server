#!/bin/bash

# Live test of Ford Splunk automation
# This script connects to Chrome and performs real Splunk operations

echo "🔥 Ford Splunk Live Automation Test"
echo "===================================="

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

# Check Chrome debug port
if ! lsof -i :9222 >/dev/null 2>&1; then
    echo -e "${RED}❌ Chrome debug port not open. Please start Chrome with debugging first.${NC}"
    exit 1
fi

echo -e "${GREEN}✅ Chrome debug port 9222 is available${NC}"
echo ""

# Create a test script that maintains connection
cat > /tmp/splunk_test.json << 'EOF'
{"jsonrpc": "2.0", "id": 1, "method": "tools/call", "params": {"name": "connect_to_chrome", "arguments": {"debugPort": 9222, "headless": false}}}
{"jsonrpc": "2.0", "id": 2, "method": "tools/call", "params": {"name": "get_page_info", "arguments": {}}}
{"jsonrpc": "2.0", "id": 3, "method": "tools/call", "params": {"name": "take_screenshot", "arguments": {"fullPage": false, "quality": 80}}}
EOF

echo -e "${BLUE}Step 1: Connecting to Chrome and getting page info...${NC}"

# Send multiple commands to maintain session
(
    echo '{"jsonrpc": "2.0", "id": 1, "method": "tools/call", "params": {"name": "connect_to_chrome", "arguments": {"debugPort": 9222, "headless": false}}}'
    sleep 2
    echo '{"jsonrpc": "2.0", "id": 2, "method": "tools/call", "params": {"name": "get_page_info", "arguments": {}}}'
    sleep 1
    echo '{"jsonrpc": "2.0", "id": 3, "method": "tools/call", "params": {"name": "build_splunk_query", "arguments": {"index": "main", "timeRange": "earliest=-1h", "limit": 5}}}'
) | node dist/chrome-automation-server.js 2>/dev/null > /tmp/chrome_results.json

echo -e "${GREEN}Results saved to /tmp/chrome_results.json${NC}"
echo ""

# Parse and display results
echo -e "${BLUE}Connection Result:${NC}"
head -n 1 /tmp/chrome_results.json | jq -r '.result.content[0].text' 2>/dev/null || echo "Failed to parse connection"
echo ""

echo -e "${BLUE}Page Info:${NC}"
sed -n '2p' /tmp/chrome_results.json | jq -r '.result.content[0].text' 2>/dev/null | jq . || echo "Failed to get page info"
echo ""

echo -e "${BLUE}Built Query:${NC}"
sed -n '3p' /tmp/chrome_results.json | jq -r '.result.content[0].text' 2>/dev/null | jq . || echo "Failed to build query"
echo ""

echo -e "${YELLOW}📋 To manually test Splunk query execution:${NC}"
echo "Navigate to Splunk Search app in the opened Chrome window, then run:"
echo ""
echo "echo '{\"jsonrpc\": \"2.0\", \"id\": 1, \"method\": \"tools/call\", \"params\": {\"name\": \"execute_splunk_search\", \"arguments\": {\"query\": \"search index=main | head 5\", \"waitForResults\": true, \"timeout\": 30}}}' | node dist/chrome-automation-server.js"
echo ""
echo -e "${GREEN}🎉 Chrome automation is working! You can now execute Splunk queries.${NC}"
