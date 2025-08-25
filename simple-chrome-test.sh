#!/bin/bash

# Simple Chrome connection test
echo "🔗 Testing Chrome Connection..."

# Step 1: Test connection
echo "Step 1: Connecting to Chrome..."
CONNECTION=$(echo '{"jsonrpc": "2.0", "id": 1, "method": "tools/call", "params": {"name": "connect_to_chrome", "arguments": {"debugPort": 9222}}}' | \
  timeout 10s node dist/chrome-automation-server.js 2>/dev/null | head -n 1)

echo "Connection result:"
echo "$CONNECTION" | jq . 2>/dev/null || echo "$CONNECTION"
echo ""

# Step 2: Get page info 
echo "Step 2: Getting page information..."
(
  echo '{"jsonrpc": "2.0", "id": 1, "method": "tools/call", "params": {"name": "connect_to_chrome", "arguments": {"debugPort": 9222}}}'
  sleep 1
  echo '{"jsonrpc": "2.0", "id": 2, "method": "tools/call", "params": {"name": "get_page_info", "arguments": {}}}'
) | node dist/chrome-automation-server.js 2>/dev/null > /tmp/test_results.json

echo "Page info:"
tail -n 1 /tmp/test_results.json | jq . 2>/dev/null || tail -n 1 /tmp/test_results.json
echo ""

echo "🎯 Ready to execute queries! Try this command:"
echo "echo '{\"jsonrpc\": \"2.0\", \"id\": 1, \"method\": \"tools/call\", \"params\": {\"name\": \"execute_splunk_search\", \"arguments\": {\"query\": \"search index=main | head 5\", \"timeout\": 30}}}' | node dist/chrome-automation-server.js"
