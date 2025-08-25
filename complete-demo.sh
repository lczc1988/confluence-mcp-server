#!/bin/bash

echo "🔧 Ford Splunk Complete Demo"
echo "============================="

# Step 1: Connect and navigate to search page
echo "Step 1: Navigating to Splunk Search page..."
echo ""

# First connect and navigate
(
  echo '{"jsonrpc": "2.0", "id": 1, "method": "tools/call", "params": {"name": "connect_to_chrome", "arguments": {"debugPort": 9222}}}'
  sleep 2
  echo '{"jsonrpc": "2.0", "id": 2, "method": "tools/call", "params": {"name": "get_page_info", "arguments": {}}}'
) | node dist/chrome-automation-server.js 2>/dev/null > /tmp/navigation_result.json

echo "Current page:"
tail -n 1 /tmp/navigation_result.json | jq -r '.result.content[0].text' 2>/dev/null | jq '.url, .title' 2>/dev/null || echo "Could not get page info"
echo ""

echo "🎯 Instructions for Manual Testing:"
echo ""
echo "1. In the Chrome window that opened, make sure you're logged into Ford Splunk"
echo "2. Navigate to: Search & Reporting app"
echo "3. Once you're on the search page, run this query command:"
echo ""
echo "echo '{\"jsonrpc\": \"2.0\", \"id\": 1, \"method\": \"tools/call\", \"params\": {\"name\": \"execute_splunk_search\", \"arguments\": {\"query\": \"search index=main | head 5\", \"waitForResults\": true, \"timeout\": 30}}}' | node dist/chrome-automation-server.js"
echo ""
echo "📋 Alternative: Use the query builder:"
echo ""
echo "echo '{\"jsonrpc\": \"2.0\", \"id\": 1, \"method\": \"tools/call\", \"params\": {\"name\": \"build_splunk_query\", \"arguments\": {\"index\": \"main\", \"timeRange\": \"earliest=-1h\", \"limit\": 10}}}' | node dist/chrome-automation-server.js"
echo ""
echo "🔧 For screenshots:"
echo ""
echo "echo '{\"jsonrpc\": \"2.0\", \"id\": 1, \"method\": \"tools/call\", \"params\": {\"name\": \"take_screenshot\", \"arguments\": {\"fullPage\": false}}}' | node dist/chrome-automation-server.js"
