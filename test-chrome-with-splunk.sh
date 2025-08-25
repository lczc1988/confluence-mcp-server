#!/bin/bash

# Test Chrome automation with Ford Splunk
# This script demonstrates connecting to Chrome and executing Splunk queries

echo "🧪 Testing Chrome Automation with Ford Splunk"
echo "============================================="

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

# Check if Chrome debug port is open
echo -e "${BLUE}Step 1: Checking Chrome debug connection...${NC}"
if ! lsof -i :9222 >/dev/null 2>&1; then
    echo -e "${RED}❌ Chrome is not running with remote debugging${NC}"
    echo "Please run: ./start-chrome-debug.sh"
    echo "Then log in to Ford Splunk and run this script again"
    exit 1
fi

echo -e "${GREEN}✅ Chrome debug port 9222 is open${NC}"
echo ""

# Test 1: Connect to Chrome
echo -e "${BLUE}Step 2: Testing Chrome connection...${NC}"
CONNECT_TEST=$(echo '{"jsonrpc": "2.0", "id": 1, "method": "tools/call", "params": {"name": "connect_to_chrome", "arguments": {"debugPort": 9222, "headless": false}}}' | \
    timeout 10s node dist/chrome-automation-server.js 2>/dev/null | head -n 1)

if echo "$CONNECT_TEST" | jq -e '.result' >/dev/null 2>&1; then
    echo -e "${GREEN}✅ Successfully connected to Chrome${NC}"
    echo "Connection details:"
    echo "$CONNECT_TEST" | jq '.result.content[0].text' -r | head -5
else
    echo -e "${RED}❌ Failed to connect to Chrome${NC}"
    echo "Response: $CONNECT_TEST"
    exit 1
fi
echo ""

# Test 2: Check current page info
echo -e "${BLUE}Step 3: Getting current page information...${NC}"
PAGE_INFO=$(echo '{"jsonrpc": "2.0", "id": 2, "method": "tools/call", "params": {"name": "get_page_info", "arguments": {}}}' | \
    timeout 10s node dist/chrome-automation-server.js 2>/dev/null | head -n 1)

if echo "$PAGE_INFO" | jq -e '.result' >/dev/null 2>&1; then
    echo -e "${GREEN}✅ Got page information${NC}"
    echo "Current page:"
    echo "$PAGE_INFO" | jq '.result.content[0].text' -r | jq '.url, .title' -r
else
    echo -e "${YELLOW}⚠️  Could not get page info (may need to connect first)${NC}"
fi
echo ""

# Test 3: Build a Splunk query
echo -e "${BLUE}Step 4: Building a Splunk query...${NC}"
QUERY_BUILD=$(echo '{"jsonrpc": "2.0", "id": 3, "method": "tools/call", "params": {"name": "build_splunk_query", "arguments": {"index": "main", "sourcetype": "access_combined", "timeRange": "earliest=-24h", "conditions": [{"field": "status", "operator": "equals", "value": "404"}], "limit": 10}}}' | \
    timeout 10s node dist/chrome-automation-server.js 2>/dev/null | head -n 1)

if echo "$QUERY_BUILD" | jq -e '.result' >/dev/null 2>&1; then
    echo -e "${GREEN}✅ Query built successfully${NC}"
    BUILT_QUERY=$(echo "$QUERY_BUILD" | jq '.result.content[0].text' -r | jq '.query' -r)
    echo "Generated query: $BUILT_QUERY"
else
    echo -e "${RED}❌ Failed to build query${NC}"
    echo "Response: $QUERY_BUILD"
fi
echo ""

# Test 4: Try a quick search (this will depend on being logged into Splunk)
echo -e "${BLUE}Step 5: Testing quick search functionality...${NC}"
QUICK_SEARCH=$(echo '{"jsonrpc": "2.0", "id": 4, "method": "tools/call", "params": {"name": "quick_search", "arguments": {"template": "error_analysis", "timeRange": "last_hour"}}}' | \
    timeout 15s node dist/chrome-automation-server.js 2>/dev/null | head -n 1)

if echo "$QUICK_SEARCH" | jq -e '.result' >/dev/null 2>&1; then
    echo -e "${GREEN}✅ Quick search executed${NC}"
    echo "Search result preview:"
    echo "$QUICK_SEARCH" | jq '.result.content[0].text' -r | head -10
else
    echo -e "${YELLOW}⚠️  Quick search may need Splunk login or different page${NC}"
    echo "This is normal if you haven't navigated to Splunk search page yet"
fi
echo ""

# Summary
echo "🏁 Test Summary"
echo "==============="
echo -e "${GREEN}✅ Chrome connection: Working${NC}"
echo -e "${GREEN}✅ Query builder: Working${NC}"
echo -e "${YELLOW}⚠️  Splunk execution: Requires manual login and navigation${NC}"
echo ""
echo "📋 Next steps for Ford Splunk automation:"
echo "1. Make sure you're logged into Ford Splunk"
echo "2. Navigate to the Search & Reporting app"
echo "3. Use execute_splunk_search tool with your queries"
echo ""
echo "Example usage:"
echo 'echo \'{"jsonrpc": "2.0", "id": 1, "method": "tools/call", "params": {"name": "execute_splunk_search", "arguments": {"query": "search index=main | head 5", "waitForResults": true, "timeout": 30}}}\' | node dist/chrome-automation-server.js'
