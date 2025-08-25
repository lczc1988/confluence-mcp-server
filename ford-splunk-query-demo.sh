#!/bin/bash

# Ford Splunk Query Demo - Working Version
echo "🚀 Ford Splunk Chrome Automation Demo"
echo "======================================"

# Check Chrome debug port
if ! lsof -i :9222 >/dev/null 2>&1; then
    echo "❌ Chrome debug port not available. Please run:"
    echo "  ./start-chrome-debug.sh"
    exit 1
fi

echo "✅ Chrome debug port available"
echo ""

# Function to execute a query
execute_query() {
    local query="$1"
    local description="$2"
    
    echo "🔍 $description"
    echo "📝 Query: $query"
    echo ""
    
    # Execute the query
    local result=$(echo "{\"jsonrpc\": \"2.0\", \"id\": 1, \"method\": \"tools/call\", \"params\": {\"name\": \"execute_splunk_search\", \"arguments\": {\"query\": \"$query\", \"waitForResults\": true, \"timeout\": 30}}}" | \
        timeout 35s node dist/chrome-automation-server.js 2>/dev/null)
    
    echo "📊 Result:"
    echo "$result" | jq . 2>/dev/null || echo "$result"
    echo ""
    echo "----------------------------------------"
    echo ""
}

# Demo queries
echo "🎯 Executing Demo Queries..."
echo ""

# Query 1: Basic search
execute_query "search index=main | head 10" "Basic Index Search (10 results)"

# Query 2: Error analysis
execute_query "search index=main error | head 5" "Error Analysis (5 results)"

# Query 3: Time-based search
execute_query "search index=main earliest=-1h | stats count by sourcetype" "Stats by Sourcetype (last hour)"

echo "🎉 Demo Complete!"
echo ""
echo "💡 To execute your own queries:"
echo "   Replace the query in execute_query function calls above"
echo "   Or use the command directly:"
echo ""
echo "echo '{\"jsonrpc\": \"2.0\", \"id\": 1, \"method\": \"tools/call\", \"params\": {\"name\": \"execute_splunk_search\", \"arguments\": {\"query\": \"YOUR_QUERY_HERE\", \"waitForResults\": true, \"timeout\": 30}}}' | node dist/chrome-automation-server.js"
