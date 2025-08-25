#!/bin/bash

# Ford Splunk SSO Test Script
# This script helps test Ford SSO integration with Splunk

echo "=== Ford Splunk SSO Connection Test ==="
echo "This script will test your Ford SSO connection to Splunk"
echo

# Color codes
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

# Check if .env exists
if [ ! -f .env ]; then
    echo -e "${RED}❌ .env file not found${NC}"
    echo "Please create .env file with Ford Splunk configuration"
    echo "Refer to FORD_SPLUNK_SSO_GUIDE.md for setup instructions"
    exit 1
fi

# Source environment variables
source .env

# Validate Ford Splunk configuration
echo -e "${BLUE}🔍 Checking Ford Splunk Configuration...${NC}"

if [ -z "$SPLUNK_BASE_URL" ]; then
    echo -e "${RED}❌ SPLUNK_BASE_URL not set${NC}"
    exit 1
fi

echo -e "${GREEN}✅ Splunk URL: $SPLUNK_BASE_URL${NC}"

# Check auth method
auth_method=${SPLUNK_AUTH_METHOD:-basic}
echo -e "${GREEN}✅ Auth Method: $auth_method${NC}"

case $auth_method in
    "token")
        if [ -z "$SPLUNK_API_TOKEN" ] && [ -z "$SPLUNK_AUTH_TOKEN" ]; then
            echo -e "${RED}❌ Token auth selected but no token provided${NC}"
            echo "Set SPLUNK_API_TOKEN or SPLUNK_AUTH_TOKEN in .env file"
            exit 1
        fi
        echo -e "${GREEN}✅ API Token configured${NC}"
        ;;
    "session")
        if [ -z "$SPLUNK_SESSION_KEY" ]; then
            echo -e "${RED}❌ Session auth selected but no session key provided${NC}"
            echo "Set SPLUNK_SESSION_KEY in .env file"
            exit 1
        fi
        echo -e "${GREEN}✅ Session key configured${NC}"
        ;;
    "basic")
        if [ -z "$SPLUNK_USERNAME" ] || [ -z "$SPLUNK_PASSWORD" ]; then
            echo -e "${RED}❌ Basic auth selected but username/password missing${NC}"
            echo "Set SPLUNK_USERNAME and SPLUNK_PASSWORD in .env file"
            exit 1
        fi
        echo -e "${GREEN}✅ Basic auth credentials configured${NC}"
        ;;
    *)
        echo -e "${RED}❌ Invalid auth method: $auth_method${NC}"
        echo "Valid methods: token, session, basic"
        exit 1
        ;;
esac

echo

# Build project
echo -e "${BLUE}🏗️  Building project...${NC}"
npm run build > /dev/null 2>&1

if [ $? -ne 0 ]; then
    echo -e "${RED}❌ Build failed${NC}"
    npm run build
    exit 1
fi

echo -e "${GREEN}✅ Build successful${NC}"
echo

# Test network connectivity
echo -e "${BLUE}🌐 Testing network connectivity...${NC}"

# Extract hostname and port from URL
hostname=$(echo $SPLUNK_BASE_URL | sed -n 's|.*://\([^:/]*\).*|\1|p')
port=$(echo $SPLUNK_BASE_URL | sed -n 's|.*:\([0-9]*\).*|\1|p')
port=${port:-8089}

echo "Testing connection to $hostname:$port..."

# Test basic connectivity (timeout after 5 seconds)
if timeout 5 nc -z $hostname $port 2>/dev/null; then
    echo -e "${GREEN}✅ Network connection successful${NC}"
else
    echo -e "${YELLOW}⚠️  Cannot connect to $hostname:$port${NC}"
    echo "This might be normal if you're not on Ford VPN or behind firewall"
fi

echo

# Test Ford Splunk MCP Server
echo -e "${BLUE}🔍 Testing Ford Splunk MCP Server...${NC}"

# Test SSO connection
echo "Testing SSO authentication..."
response=$(timeout 15s bash -c 'echo "{\"jsonrpc\":\"2.0\",\"id\":1,\"method\":\"tools/call\",\"params\":{\"name\":\"test_sso_connection\",\"arguments\":{}}}" | node dist/ford-splunk-server.js' 2>/dev/null)

if [ $? -eq 0 ] && echo "$response" | grep -q "successful"; then
    echo -e "${GREEN}✅ Ford SSO authentication successful!${NC}"
    echo "$response" | jq -r '.result.content[0].text' 2>/dev/null || echo "$response"
else
    echo -e "${RED}❌ Ford SSO authentication failed${NC}"
    echo "Response: $response"
    echo
    echo "Troubleshooting suggestions:"
    echo "1. Ensure you're connected to Ford VPN"
    echo "2. Verify Splunk URL is correct"
    echo "3. Check your credentials/tokens"
    echo "4. Contact Ford IT for Splunk access"
    exit 1
fi

echo

# Test tools listing
echo -e "${BLUE}📋 Testing available tools...${NC}"
response=$(timeout 10s bash -c 'echo "{\"jsonrpc\":\"2.0\",\"id\":1,\"method\":\"tools/list\",\"params\":{}}" | node dist/ford-splunk-server.js' 2>/dev/null)

if [ $? -eq 0 ] && echo "$response" | grep -q "tools"; then
    echo -e "${GREEN}✅ Tools listing successful${NC}"
    echo "Available tools:"
    echo "$response" | grep -o '"name":"[^"]*"' | sed 's/"name":"\([^"]*\)"/  - \1/' | sort
else
    echo -e "${RED}❌ Failed to list tools${NC}"
    echo "Response: $response"
fi

echo

# Test index listing (if successful so far)
if echo "$response" | grep -q "tools"; then
    echo -e "${BLUE}📊 Testing index access...${NC}"
    index_response=$(timeout 20s bash -c 'echo "{\"jsonrpc\":\"2.0\",\"id\":1,\"method\":\"tools/call\",\"params\":{\"name\":\"get_indexes\",\"arguments\":{}}}" | node dist/ford-splunk-server.js' 2>/dev/null)
    
    if [ $? -eq 0 ] && echo "$index_response" | grep -q "indexes"; then
        echo -e "${GREEN}✅ Index access successful${NC}"
        echo "Sample indexes found:"
        echo "$index_response" | jq -r '.result.content[0].text' 2>/dev/null | head -10 || echo "$index_response" | head -5
    else
        echo -e "${YELLOW}⚠️  Index access limited or failed${NC}"
        echo "This might be due to permission restrictions"
    fi
fi

echo
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo -e "${GREEN}🎉 Ford Splunk SSO Test Summary${NC}"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo
echo "Configuration:"
echo "  • Splunk URL: $SPLUNK_BASE_URL"
echo "  • Auth Method: $auth_method"
echo "  • Default Index: ${SPLUNK_DEFAULT_INDEX:-main}"
echo
echo "Next Steps:"
echo "1. Start Ford Splunk server: npm run start:ford-splunk"
echo "2. Configure Claude Desktop with Ford-specific settings"
echo "3. Review Ford Splunk guide: FORD_SPLUNK_SSO_GUIDE.md"
echo
echo "Need help? Contact:"
echo "  • Ford IT Service Desk for Splunk access"
echo "  • Your Splunk administrator for index permissions"
echo
echo -e "${GREEN}Ready to use Ford Splunk MCP server! 🚀${NC}"
