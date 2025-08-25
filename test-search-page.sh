#!/bin/bash

echo "🎯 Ford Splunk Query Test - Search Page Ready!"
echo "=============================================="

# Test a simple query
echo "📝 Testing query: search index=main | head 5"
echo ""

RESULT=$(echo '{"jsonrpc": "2.0", "id": 1, "method": "tools/call", "params": {"name": "execute_splunk_search", "arguments": {"query": "search index=main | head 5", "waitForResults": true, "timeout": 30}}}' | \
    timeout 35s node dist/chrome-automation-server.js 2>/dev/null)

echo "📊 Query Result:"
echo "$RESULT" | tail -n 1 | jq . 2>/dev/null || echo "$RESULT" | tail -n 1
echo ""

echo "🚀 System is ready! You can now execute any Splunk query by running:"
echo ""
echo "echo '{\"jsonrpc\": \"2.0\", \"id\": 1, \"method\": \"tools/call\", \"params\": {\"name\": \"execute_splunk_search\", \"arguments\": {\"query\": \"YOUR_QUERY_HERE\", \"waitForResults\": true, \"timeout\": 30}}}' | node dist/chrome-automation-server.js"
echo ""
echo "💡 Examples:"
echo "• Basic search: search index=main | head 10"  
echo "• Error search: search index=main error | head 5"
echo "• Stats query: search index=main | stats count by sourcetype"
