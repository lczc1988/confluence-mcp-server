#!/bin/bash

# Quick Splunk MCP Server Test Script
# This script performs a basic test of the Splunk MCP server

echo "=== Quick Splunk MCP Server Test ==="
echo

# Check if .env exists
if [ ! -f .env ]; then
    echo "❌ .env file not found. Creating a template..."
    cat > .env << EOF
# Splunk MCP Server Environment Variables
SPLUNK_BASE_URL=https://your-splunk-instance.com:8089
SPLUNK_USERNAME=your-splunk-username
SPLUNK_PASSWORD=your-splunk-password
SPLUNK_DEFAULT_INDEX=main
EOF
    echo "✅ Created .env template. Please edit it with your Splunk credentials."
    exit 1
fi

# Source environment variables
source .env

# Check required environment variables
if [ -z "$SPLUNK_BASE_URL" ] || [ -z "$SPLUNK_USERNAME" ] || [ -z "$SPLUNK_PASSWORD" ]; then
    echo "❌ Missing required Splunk environment variables in .env file"
    echo "Required: SPLUNK_BASE_URL, SPLUNK_USERNAME, SPLUNK_PASSWORD"
    exit 1
fi

echo "✅ Environment variables found"

# Build the project
echo "🏗️  Building project..."
npm run build > /dev/null 2>&1

if [ $? -ne 0 ]; then
    echo "❌ Build failed"
    npm run build
    exit 1
fi

echo "✅ Build successful"

# Test basic connectivity by listing tools
echo "🔍 Testing Splunk MCP server connectivity..."

response=$(timeout 10s bash -c 'echo "{\"jsonrpc\":\"2.0\",\"id\":1,\"method\":\"tools/list\",\"params\":{}}" | node dist/splunk-server.js')

if [ $? -eq 0 ]; then
    echo "✅ Splunk MCP server responded successfully"
    echo "Available tools:"
    echo "$response" | grep -o '"name":"[^"]*"' | sed 's/"name":"\([^"]*\)"/  - \1/' | sort
else
    echo "❌ Splunk MCP server failed to respond"
    echo "Please check your Splunk credentials and server connectivity"
    exit 1
fi

echo
echo "🎉 Quick test completed successfully!"
echo "Use ./splunk-interactive-test.sh for more detailed testing"
