#!/bin/bash

# Ford Splunk Query Demo - Direct Query Execution
# This demonstrates how to send a query and get results back

echo "🔍 Ford Splunk Query Execution Demo"
echo "===================================="

# Test query - you can modify this
QUERY="search index=main | head 10"

echo "📝 Query to execute: $QUERY"
echo "🌐 Connecting to Chrome and executing query..."
echo ""

# Execute the query
RESULT=$(echo "{\"jsonrpc\": \"2.0\", \"id\": 1, \"method\": \"tools/call\", \"params\": {\"name\": \"execute_splunk_search\", \"arguments\": {\"query\": \"$QUERY\", \"waitForResults\": true, \"timeout\": 30}}}" | node dist/chrome-automation-server.js 2>/dev/null)

echo "📊 Query Result:"
echo "$RESULT" | jq . 2>/dev/null || echo "$RESULT"
echo ""

echo "🎯 To execute your own query, modify the QUERY variable in this script or run:"
echo "echo '{\"jsonrpc\": \"2.0\", \"id\": 1, \"method\": \"tools/call\", \"params\": {\"name\": \"execute_splunk_search\", \"arguments\": {\"query\": \"YOUR_QUERY_HERE\", \"waitForResults\": true, \"timeout\": 30}}}' | node dist/chrome-automation-server.js"
