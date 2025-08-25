#!/bin/bash

# Ford Splunk Chrome Automation Demo
# Demonstrates real-world usage of the Chrome automation MCP server

echo "🚗 Ford Splunk Chrome Automation Demo"
echo "====================================="
echo ""

echo "This demo shows how to use the Chrome automation MCP server"
echo "to interact with Ford Splunk using existing browser sessions."
echo ""

# Colors for output
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
NC='\033[0m'

echo -e "${BLUE}Step 1: Start Chrome with Remote Debugging${NC}"
echo "Before running this demo, start Chrome with remote debugging enabled:"
echo ""
echo "  /Applications/Google\\ Chrome.app/Contents/MacOS/Google\\ Chrome \\"
echo "    --remote-debugging-port=9222 \\"
echo "    --user-data-dir=\$HOME/chrome-dev-session"
echo ""
echo "Then navigate to Ford Splunk and log in with your SSO credentials."
echo ""

echo -e "${BLUE}Step 2: Test MCP Server Connection${NC}"
echo "Testing that the MCP server is working..."
echo ""

# Test server startup
echo "Testing server startup..."
timeout 3s node dist/chrome-automation-server.js 2>&1 | grep -q "Chrome Automation MCP Server running" && echo "✅ Server starts successfully" || echo "❌ Server startup failed"

echo ""
echo -e "${BLUE}Step 3: Available Tools${NC}"
echo "The following tools are available for Ford Splunk automation:"
echo ""

# List tools with descriptions
echo '{"jsonrpc": "2.0", "id": 1, "method": "tools/list"}' | \
timeout 5s node dist/chrome-automation-server.js 2>/dev/null | \
jq -r '.result.tools[] | "• \(.name): \(.description)"' 2>/dev/null || echo "Tools list not available"

echo ""
echo -e "${BLUE}Step 4: Example Queries${NC}"
echo "Here are example Splunk queries you can build:"
echo ""

# Example 1: Error monitoring
echo -e "${YELLOW}Error Monitoring Query:${NC}"
echo '{"jsonrpc": "2.0", "id": 1, "method": "tools/call", "params": {"name": "build_splunk_query", "arguments": {"index": "main", "searchTerms": ["error", "exception"], "timeRange": "earliest=-24h", "limit": 50}}}' | \
timeout 5s node dist/chrome-automation-server.js 2>/dev/null | \
jq -r '.result.content[0].text' 2>/dev/null | jq -r '.query' 2>/dev/null || echo "Query building failed"

echo ""

# Example 2: Security monitoring
echo -e "${YELLOW}Security Events Query:${NC}"
echo '{"jsonrpc": "2.0", "id": 1, "method": "tools/call", "params": {"name": "build_splunk_query", "arguments": {"index": "security", "searchTerms": ["failed", "login"], "timeRange": "earliest=-1h", "stats": "count by src_ip", "limit": 20}}}' | \
timeout 5s node dist/chrome-automation-server.js 2>/dev/null | \
jq -r '.result.content[0].text' 2>/dev/null | jq -r '.query' 2>/dev/null || echo "Query building failed"

echo ""

# Example 3: Quick search
echo -e "${YELLOW}Quick Search for Errors:${NC}"
echo '{"jsonrpc": "2.0", "id": 1, "method": "tools/call", "params": {"name": "quick_search", "arguments": {"searchType": "errors", "timeRange": "-6h", "index": "application"}}}' | \
timeout 5s node dist/chrome-automation-server.js 2>/dev/null | \
jq -r '.result.content[0].text' 2>/dev/null | jq -r '.query' 2>/dev/null || echo "Quick search failed"

echo ""
echo -e "${BLUE}Step 5: Usage in Claude Desktop${NC}"
echo "To use this with Claude Desktop, add this configuration to your config:"
echo ""
echo "{"
echo "  \"mcpServers\": {"
echo "    \"chrome-automation\": {"
echo "      \"command\": \"node\","
echo "      \"args\": [\"/path/to/confluencemcplocal/dist/chrome-automation-server.js\"]"
echo "    }"
echo "  }"
echo "}"
echo ""

echo -e "${BLUE}Step 6: Sample Workflow${NC}"
echo "Here's a typical workflow for Ford Splunk automation:"
echo ""
echo "1. Start Chrome with remote debugging"
echo "2. Navigate to Ford Splunk and authenticate via SSO"
echo "3. In Claude Desktop, use these commands:"
echo "   - connect_to_chrome: Connect to browser session"
echo "   - build_splunk_query: Create structured queries"
echo "   - execute_splunk_search: Run searches and get results"
echo "   - take_screenshot: Capture visual proof"
echo ""

echo -e "${GREEN}🎉 Demo Complete!${NC}"
echo ""
echo "The Chrome automation server is ready for Ford Splunk integration."
echo "For more details, see:"
echo "- CHROME_AUTOMATION_GUIDE.md"
echo "- README_CHROME_AUTOMATION.md"
echo "- claude-desktop-chrome-config.json"
