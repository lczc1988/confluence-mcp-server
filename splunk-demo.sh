#!/bin/bash

# Splunk MCP Server Demo Script
# This script demonstrates practical use cases for the Splunk MCP integration

echo "=== Splunk MCP Server Demo ==="
echo "This demo shows practical examples of using Splunk MCP server for:"
echo "1. System monitoring and alerting"
echo "2. Security incident investigation" 
echo "3. Performance analysis"
echo "4. Log analysis and troubleshooting"
echo

# Check if .env exists and build project
if [ ! -f .env ]; then
    echo "❌ Please create .env file with your Splunk credentials first"
    echo "Run: cp .env.example .env and edit with your details"
    exit 1
fi

source .env

if [ -z "$SPLUNK_BASE_URL" ] || [ -z "$SPLUNK_USERNAME" ] || [ -z "$SPLUNK_PASSWORD" ]; then
    echo "❌ Missing Splunk credentials in .env file"
    exit 1
fi

echo "🏗️  Building project..."
npm run build > /dev/null 2>&1 || { echo "❌ Build failed"; exit 1; }
echo "✅ Project built successfully"
echo

# Function to send MCP request and format response
send_mcp_request() {
    local method=$1
    local params=$2
    local description=$3
    
    echo "🔍 $description"
    echo "Query: $(echo $params | jq -r '.arguments.query // .arguments.name // "N/A"')"
    echo
    
    response=$(cat << EOF | node dist/splunk-server.js 2>/dev/null
{
  "jsonrpc": "2.0",
  "id": 1,
  "method": "$method",
  "params": $params
}
EOF
)
    
    # Extract and format the response content
    if echo "$response" | jq -e '.result.content[0].text' > /dev/null 2>&1; then
        echo "$response" | jq -r '.result.content[0].text' | head -20
        if [ $(echo "$response" | jq -r '.result.content[0].text' | wc -l) -gt 20 ]; then
            echo "... (output truncated for demo)"
        fi
    else
        echo "❌ Error: $response"
    fi
    
    echo
    echo "─────────────────────────────────────────────"
    echo
}

# Demo scenarios
echo "📋 DEMO 1: System Health Check - Getting Available Indexes"
send_mcp_request "tools/call" '{
    "name": "get_indexes", 
    "arguments": {}
}' "Listing all available Splunk indexes"

read -p "Press Enter to continue to Demo 2..."
echo

echo "🚨 DEMO 2: Security Monitoring - Searching for Failed Login Attempts"
send_mcp_request "tools/call" '{
    "name": "search_logs",
    "arguments": {
        "query": "(failed OR failure OR denied) AND (login OR authentication OR auth) | head 10",
        "earliest_time": "-24h",
        "latest_time": "now",
        "max_results": 10
    }
}' "Searching for failed login attempts in last 24 hours"

read -p "Press Enter to continue to Demo 3..."
echo

echo "⚡ DEMO 3: Performance Analysis - High Response Time Detection"
send_mcp_request "tools/call" '{
    "name": "search_logs",
    "arguments": {
        "query": "response_time > 5000 OR \"slow query\" OR \"timeout\" | head 10",
        "earliest_time": "-4h",
        "latest_time": "now",
        "max_results": 10
    }
}' "Searching for performance issues (slow responses/timeouts)"

read -p "Press Enter to continue to Demo 4..."
echo

echo "🐛 DEMO 4: Error Analysis - Application Errors and Exceptions"
send_mcp_request "tools/call" '{
    "name": "search_logs",
    "arguments": {
        "query": "ERROR OR Exception OR \"stack trace\" | stats count by host | sort -count",
        "earliest_time": "-2h",
        "latest_time": "now",
        "max_results": 15
    }
}' "Analyzing error distribution by host"

read -p "Press Enter to continue to Demo 5..."
echo

echo "🔔 DEMO 5: Alert Management - Creating a System Monitoring Alert"
alert_name="demo_high_error_rate_$(date +%s)"
send_mcp_request "tools/call" "{
    \"name\": \"create_alert\",
    \"arguments\": {
        \"name\": \"$alert_name\",
        \"search\": \"ERROR OR FATAL | stats count | where count > 50\",
        \"cron_schedule\": \"*/15 * * * *\",
        \"description\": \"Demo alert: High error rate detection (>50 errors per 15 minutes)\",
        \"email_to\": \"admin@company.com\"
    }
}" "Creating an alert for high error rates"

read -p "Press Enter to continue to Demo 6..."
echo

echo "📊 DEMO 6: Business Intelligence - Traffic Analysis"
send_mcp_request "tools/call" '{
    "name": "search_logs",
    "arguments": {
        "query": "sourcetype=access_* | eval hour=strftime(_time, \"%H\") | stats count as requests by hour | sort hour",
        "earliest_time": "-1d",
        "latest_time": "now",
        "max_results": 24
    }
}' "Analyzing hourly traffic patterns"

read -p "Press Enter to continue to Demo 7..."
echo

echo "🔍 DEMO 7: Troubleshooting - Specific User Session Analysis"
send_mcp_request "tools/call" '{
    "name": "search_logs",
    "arguments": {
        "query": "user=* | stats count, earliest(_time) as first_seen, latest(_time) as last_seen by user | eval session_duration=tostring(last_seen-first_seen, \"duration\") | sort -count",
        "earliest_time": "-4h",
        "latest_time": "now",
        "max_results": 10
    }
}' "Analyzing user session patterns"

read -p "Press Enter to see current alerts..."
echo

echo "📋 DEMO 8: Alert Review - Listing Current Alerts"
send_mcp_request "tools/call" '{
    "name": "get_alerts",
    "arguments": {
        "count": 10
    }
}' "Reviewing current Splunk alerts"

echo "🎉 Demo completed!"
echo
echo "Next steps:"
echo "1. Try the interactive test: ./splunk-interactive-test.sh"
echo "2. Review the SPL query library: SPL_QUERY_LIBRARY.md"
echo "3. Configure Claude Desktop with claude-desktop-config-example.json"
echo "4. Start using the combined server with: npm run start:combined"
echo
echo "Useful resources:"
echo "- Splunk Integration Guide: SPLUNK_INTEGRATION_GUIDE.md" 
echo "- SPL Query Examples: SPL_QUERY_LIBRARY.md"
echo "- Environment setup: .env.example"
echo
echo "🧹 Cleanup: The demo alert '$alert_name' was created. You may want to remove it from Splunk if not needed."
