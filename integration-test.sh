#!/bin/bash

# Complete Integration Test Script
# Tests both Confluence and Splunk MCP servers

echo "=== Complete MCP Server Integration Test ==="
echo "This script tests the full integration including:"
echo "- Build process"
echo "- Environment configuration"  
echo "- Confluence connectivity (if configured)"
echo "- Splunk connectivity (if configured)"
echo "- Combined server functionality"
echo

# Color codes for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Test results tracking
confluence_available=false
splunk_available=false
tests_passed=0
tests_failed=0

print_status() {
    local status=$1
    local message=$2
    if [ "$status" = "pass" ]; then
        echo -e "${GREEN}✅ PASS${NC}: $message"
        ((tests_passed++))
    elif [ "$status" = "fail" ]; then
        echo -e "${RED}❌ FAIL${NC}: $message" 
        ((tests_failed++))
    elif [ "$status" = "warn" ]; then
        echo -e "${YELLOW}⚠️  WARN${NC}: $message"
    elif [ "$status" = "info" ]; then
        echo -e "${BLUE}ℹ️  INFO${NC}: $message"
    fi
}

# Test 1: Check if .env exists
echo "🔍 Test 1: Environment Configuration"
if [ -f .env ]; then
    print_status "pass" ".env file exists"
    source .env
    
    # Check Confluence config
    if [ -n "$CONFLUENCE_BASE_URL" ] && [ -n "$CONFLUENCE_USERNAME" ] && [ -n "$CONFLUENCE_API_TOKEN" ]; then
        print_status "pass" "Confluence environment variables configured"
        confluence_available=true
    else
        print_status "warn" "Confluence not configured (optional)"
    fi
    
    # Check Splunk config
    if [ -n "$SPLUNK_BASE_URL" ] && [ -n "$SPLUNK_USERNAME" ] && [ -n "$SPLUNK_PASSWORD" ]; then
        print_status "pass" "Splunk environment variables configured"
        splunk_available=true
    else
        print_status "warn" "Splunk not configured (optional)"
    fi
    
    if [ "$confluence_available" = false ] && [ "$splunk_available" = false ]; then
        print_status "fail" "At least one service (Confluence or Splunk) must be configured"
        echo "Create .env file based on .env.example and configure your credentials"
        exit 1
    fi
else
    print_status "fail" ".env file not found"
    echo "Run: cp .env.example .env and configure your credentials"
    exit 1
fi

echo

# Test 2: Build process
echo "🔍 Test 2: Build Process"
if npm run build > /dev/null 2>&1; then
    print_status "pass" "Project builds successfully"
else
    print_status "fail" "Build failed"
    echo "Run 'npm run build' to see detailed error messages"
    exit 1
fi

# Check if output files exist
if [ -f "dist/index.js" ] && [ -f "dist/splunk-server.js" ] && [ -f "dist/combined-server.js" ]; then
    print_status "pass" "All server files compiled successfully"
else
    print_status "fail" "Missing compiled server files"
    exit 1
fi

echo

# Test 3: Test individual servers
echo "🔍 Test 3: Individual Server Tests"

test_server() {
    local server_name=$1
    local server_file=$2
    local expected_tools=$3
    
    echo "Testing $server_name server..."
    
    local response=$(timeout 10s bash -c "echo '{\"jsonrpc\":\"2.0\",\"id\":1,\"method\":\"tools/list\",\"params\":{}}' | node dist/$server_file.js" 2>/dev/null)
    
    if [ $? -eq 0 ] && echo "$response" | grep -q "tools"; then
        local tool_count=$(echo "$response" | grep -o '"name":"[^"]*"' | wc -l)
        if [ $tool_count -gt 0 ]; then
            print_status "pass" "$server_name server responds correctly ($tool_count tools available)"
            echo "$response" | grep -o '"name":"[^"]*"' | sed 's/"name":"\([^"]*\)"/    - \1/' | sort
        else
            print_status "fail" "$server_name server responds but no tools found"
        fi
    else
        print_status "fail" "$server_name server failed to respond or responded with error"
    fi
}

if [ "$confluence_available" = true ]; then
    test_server "Confluence" "index" 5
else
    print_status "info" "Skipping Confluence server test (not configured)"
fi

if [ "$splunk_available" = true ]; then
    test_server "Splunk" "splunk-server" 4
else
    print_status "info" "Skipping Splunk server test (not configured)"
fi

echo

# Test 4: Combined server test
echo "🔍 Test 4: Combined Server Test"
response=$(timeout 15s bash -c 'echo "{\"jsonrpc\":\"2.0\",\"id\":1,\"method\":\"tools/list\",\"params\":{}}" | node dist/combined-server.js' 2>/dev/null)

if [ $? -eq 0 ] && echo "$response" | grep -q "tools"; then
    tool_count=$(echo "$response" | grep -o '"name":"[^"]*"' | wc -l)
    print_status "pass" "Combined server responds correctly ($tool_count tools available)"
    
    # List available tools
    echo "Available tools:"
    echo "$response" | grep -o '"name":"[^"]*"' | sed 's/"name":"\([^"]*\)"/    - \1/' | sort
    
    # Check for expected tools
    if [ "$confluence_available" = true ] && echo "$response" | grep -q "confluence"; then
        print_status "pass" "Confluence tools detected in combined server"
    fi
    
    if [ "$splunk_available" = true ] && echo "$response" | grep -q "splunk"; then
        print_status "pass" "Splunk tools detected in combined server"
    fi
else
    print_status "fail" "Combined server failed to respond"
fi

echo

# Test 5: Script availability
echo "🔍 Test 5: Helper Scripts"
scripts=("interactive-test.sh" "splunk-quick-test.sh" "splunk-interactive-test.sh" "splunk-demo.sh")

for script in "${scripts[@]}"; do
    if [ -f "$script" ] && [ -x "$script" ]; then
        print_status "pass" "$script is available and executable"
    else
        print_status "fail" "$script is missing or not executable"
    fi
done

echo

# Test 6: Documentation
echo "🔍 Test 6: Documentation Files"
docs=("README.md" "SPLUNK_INTEGRATION_GUIDE.md" "SPL_QUERY_LIBRARY.md" "claude-desktop-config-example.json")

for doc in "${docs[@]}"; do
    if [ -f "$doc" ]; then
        print_status "pass" "$doc is available"
    else
        print_status "fail" "$doc is missing"
    fi
done

echo

# Final summary
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "🏁 Integration Test Summary"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo

if [ $tests_passed -gt 0 ]; then
    print_status "pass" "$tests_passed tests passed"
fi

if [ $tests_failed -gt 0 ]; then
    print_status "fail" "$tests_failed tests failed"
fi

echo
echo "Configuration Status:"
if [ "$confluence_available" = true ]; then
    echo -e "  ${GREEN}✅ Confluence${NC}: Configured and ready"
else
    echo -e "  ${YELLOW}⚠️  Confluence${NC}: Not configured"
fi

if [ "$splunk_available" = true ]; then
    echo -e "  ${GREEN}✅ Splunk${NC}: Configured and ready"
else
    echo -e "  ${YELLOW}⚠️  Splunk${NC}: Not configured"
fi

echo
echo "Next Steps:"
if [ "$confluence_available" = true ] && [ "$splunk_available" = true ]; then
    echo "🎉 Full integration ready! You can:"
    echo "   • Start combined server: npm run start:combined"
    echo "   • Run demos: ./splunk-demo.sh"
    echo "   • Configure Claude Desktop with claude-desktop-config-example.json"
elif [ "$confluence_available" = true ]; then
    echo "📝 Confluence integration ready!"
    echo "   • Start Confluence server: npm run start:confluence"
    echo "   • Test with: ./interactive-test.sh"
elif [ "$splunk_available" = true ]; then
    echo "📊 Splunk integration ready!"
    echo "   • Start Splunk server: npm run start:splunk"
    echo "   • Test with: ./splunk-interactive-test.sh"
    echo "   • Run demos: ./splunk-demo.sh"
fi

echo "   • Review documentation: README.md"
echo "   • Check SPL examples: SPL_QUERY_LIBRARY.md"

if [ $tests_failed -eq 0 ]; then
    echo
    echo -e "${GREEN}🎉 All tests passed! Your MCP server integration is ready to use.${NC}"
    exit 0
else
    echo
    echo -e "${RED}⚠️  Some tests failed. Please review the issues above before proceeding.${NC}"
    exit 1
fi
