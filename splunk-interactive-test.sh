#!/bin/bash

# Splunk MCP Server Interactive Test Script
# This script helps you test the Splunk MCP server functionality

echo "=== Splunk MCP Server Interactive Test ==="
echo "Make sure you have set up your .env file with Splunk credentials"
echo

# Check if .env exists
if [ ! -f .env ]; then
    echo "❌ .env file not found. Please create one based on .env.example"
    echo "You need to set: SPLUNK_BASE_URL, SPLUNK_USERNAME, SPLUNK_PASSWORD"
    exit 1
fi

# Source environment variables
source .env

# Check required environment variables
if [ -z "$SPLUNK_BASE_URL" ] || [ -z "$SPLUNK_USERNAME" ] || [ -z "$SPLUNK_PASSWORD" ]; then
    echo "❌ Missing required environment variables. Please check your .env file:"
    echo "   SPLUNK_BASE_URL=${SPLUNK_BASE_URL:-<not set>}"
    echo "   SPLUNK_USERNAME=${SPLUNK_USERNAME:-<not set>}"
    echo "   SPLUNK_PASSWORD=${SPLUNK_PASSWORD:-<not set>}"
    exit 1
fi

echo "✅ Environment variables loaded"
echo "   Splunk URL: $SPLUNK_BASE_URL"
echo "   Username: $SPLUNK_USERNAME"
echo

# Build the project
echo "🏗️  Building project..."
npm run build

if [ $? -ne 0 ]; then
    echo "❌ Build failed"
    exit 1
fi

echo "✅ Build successful"
echo

# Function to send MCP request
send_request() {
    local method=$1
    local params=$2
    
    cat << EOF | node dist/splunk-server.js
{
  "jsonrpc": "2.0",
  "id": 1,
  "method": "$method",
  "params": $params
}
EOF
}

# Test connection by getting indexes
echo "🔍 Testing connection by getting available indexes..."
response=$(send_request "tools/call" '{
  "name": "get_indexes",
  "arguments": {}
}')

echo "Response: $response"
echo

# Interactive menu
while true; do
    echo "=== Splunk MCP Server Test Menu ==="
    echo "1. List available indexes"
    echo "2. Search logs (basic)"
    echo "3. Search logs (with time range)"
    echo "4. Search for errors in the last hour"
    echo "5. List alerts/saved searches"
    echo "6. Create a test alert"
    echo "7. Custom SPL query"
    echo "8. Exit"
    echo
    read -p "Choose an option (1-8): " choice

    case $choice in
        1)
            echo "📋 Getting available indexes..."
            response=$(send_request "tools/call" '{
                "name": "get_indexes",
                "arguments": {}
            }')
            echo "Response: $response"
            ;;
        2)
            read -p "Enter search query (e.g., 'host=myserver'): " query
            echo "🔍 Searching: $query"
            response=$(send_request "tools/call" "{
                \"name\": \"search_logs\",
                \"arguments\": {
                    \"query\": \"$query\",
                    \"max_results\": 10
                }
            }")
            echo "Response: $response"
            ;;
        3)
            read -p "Enter search query: " query
            read -p "Enter earliest time (e.g., -1h, -1d): " earliest
            read -p "Enter latest time (e.g., now): " latest
            echo "🔍 Searching: $query from $earliest to $latest"
            response=$(send_request "tools/call" "{
                \"name\": \"search_logs\",
                \"arguments\": {
                    \"query\": \"$query\",
                    \"earliest_time\": \"$earliest\",
                    \"latest_time\": \"$latest\",
                    \"max_results\": 20
                }
            }")
            echo "Response: $response"
            ;;
        4)
            echo "🔍 Searching for errors in the last hour..."
            response=$(send_request "tools/call" '{
                "name": "search_logs",
                "arguments": {
                    "query": "error OR ERROR OR exception OR Exception | head 10",
                    "earliest_time": "-1h",
                    "latest_time": "now",
                    "max_results": 10
                }
            }')
            echo "Response: $response"
            ;;
        5)
            echo "📋 Getting alerts/saved searches..."
            response=$(send_request "tools/call" '{
                "name": "get_alerts",
                "arguments": {
                    "count": 10
                }
            }')
            echo "Response: $response"
            ;;
        6)
            read -p "Enter alert name: " alert_name
            read -p "Enter search query: " alert_search
            read -p "Enter cron schedule (e.g., '0 */4 * * *'): " cron_schedule
            read -p "Enter description (optional): " description
            read -p "Enter email address (optional): " email
            
            echo "📧 Creating alert: $alert_name"
            response=$(send_request "tools/call" "{
                \"name\": \"create_alert\",
                \"arguments\": {
                    \"name\": \"$alert_name\",
                    \"search\": \"$alert_search\",
                    \"cron_schedule\": \"$cron_schedule\"
                    $([ -n "$description" ] && echo ", \"description\": \"$description\"")
                    $([ -n "$email" ] && echo ", \"email_to\": \"$email\"")
                }
            }")
            echo "Response: $response"
            ;;
        7)
            echo "Enter your custom SPL query (Splunk Processing Language):"
            echo "Examples:"
            echo "  - index=main sourcetype=access_combined | head 10"
            echo "  - index=main error | stats count by host"
            echo "  - index=main | eval hour=strftime(_time, \"%H\") | stats count by hour"
            echo
            read -p "SPL Query: " custom_query
            read -p "Max results (default 100): " max_results
            max_results=${max_results:-100}
            
            echo "🔍 Running custom query..."
            response=$(send_request "tools/call" "{
                \"name\": \"search_logs\",
                \"arguments\": {
                    \"query\": \"$custom_query\",
                    \"max_results\": $max_results
                }
            }")
            echo "Response: $response"
            ;;
        8)
            echo "👋 Goodbye!"
            exit 0
            ;;
        *)
            echo "❌ Invalid option. Please choose 1-8."
            ;;
    esac
    
    echo
    read -p "Press Enter to continue..."
    echo
done
