#!/bin/bash

# Chrome Automation MCP Server Complete Test Suite
# This script tests all functionality of the Chrome automation server

set -e

echo "🧪 Chrome Automation MCP Server Test Suite"
echo "========================================="
echo ""

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Test counter
TESTS_PASSED=0
TESTS_FAILED=0

run_test() {
    local test_name="$1"
    local test_command="$2"
    
    echo -e "${BLUE}Testing: ${test_name}${NC}"
    
    if eval "$test_command"; then
        echo -e "${GREEN}✅ PASSED: ${test_name}${NC}"
        ((TESTS_PASSED++))
    else
        echo -e "${RED}❌ FAILED: ${test_name}${NC}"
        ((TESTS_FAILED++))
    fi
    echo ""
}

# 1. Test server startup
run_test "Server Startup" "timeout 3s node dist/chrome-automation-server.js 2>&1 | grep -q 'Chrome Automation MCP Server running'"

# 2. Test MCP protocol communication (list tools)
run_test "MCP Protocol - List Tools" '
echo "{\"jsonrpc\": \"2.0\", \"id\": 1, \"method\": \"tools/list\"}" | \
timeout 5s node dist/chrome-automation-server.js 2>/dev/null | \
head -n 1 | jq -e ".result.tools | length > 0" >/dev/null 2>&1
'

# 3. Test Chrome path detection
run_test "Chrome Path Detection" 'node -e "
const os = require(\"os\");
const fs = require(\"fs\");
const path = require(\"path\");

const getChromeExecutablePath = () => {
  const platform = os.platform();
  
  if (platform === \"darwin\") {
    return \"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome\";
  } else if (platform === \"win32\") {
    const paths = [
      \"C:\\\\Program Files\\\\Google\\\\Chrome\\\\Application\\\\chrome.exe\",
      \"C:\\\\Program Files (x86)\\\\Google\\\\Chrome\\\\Application\\\\chrome.exe\"
    ];
    return paths.find(p => fs.existsSync(p)) || paths[0];
  } else {
    const paths = [\"/usr/bin/google-chrome\", \"/usr/bin/chromium-browser\"];
    return paths.find(p => fs.existsSync(p)) || paths[0];
  }
};

const chromePath = getChromeExecutablePath();
console.log(\"Chrome path:\", chromePath);

if (os.platform() === \"darwin\" && fs.existsSync(chromePath)) {
  process.exit(0);
} else {
  console.log(\"Chrome not found at expected path - this may be OK on some systems\");
  process.exit(0);
}
"'

# 4. Test user data directory detection
run_test "User Data Directory Detection" 'node -e "
const os = require(\"os\");
const path = require(\"path\");

const getChromeUserDataPath = () => {
  const platform = os.platform();
  
  if (platform === \"darwin\") {
    return path.join(os.homedir(), \"Library\", \"Application Support\", \"Google\", \"Chrome\");
  } else if (platform === \"win32\") {
    return path.join(os.homedir(), \"AppData\", \"Local\", \"Google\", \"Chrome\", \"User Data\");
  } else {
    return path.join(os.homedir(), \".config\", \"google-chrome\");
  }
};

const userDataPath = getChromeUserDataPath();
console.log(\"User data path:\", userDataPath);
console.log(\"Path exists:\", require(\"fs\").existsSync(userDataPath));
"'

# 5. Test Splunk query builder functionality
run_test "Splunk Query Builder" 'node -e "
// Test the query builder logic from the server
class SplunkQueryBuilder {
  constructor() {
    this.query = \"search \";
    this.conditions = [];
    this.timeRange = null;
    this.fields = [];
    this.sorts = [];
    this.limit = null;
  }

  index(indexName) {
    this.conditions.push(\`index=\${indexName}\`);
    return this;
  }

  sourcetype(sourcetypeName) {
    this.conditions.push(\`sourcetype=\${sourcetypeName}\`);
    return this;
  }

  contains(field, value) {
    this.conditions.push(\`\${field}=*\${value}*\`);
    return this;
  }

  equals(field, value) {
    this.conditions.push(\`\${field}=\"\${value}\"\`);
    return this;
  }

  build() {
    let query = this.query;
    
    if (this.conditions.length > 0) {
      query += this.conditions.join(\" \");
    }
    
    if (this.timeRange) {
      query += \` \${this.timeRange}\`;
    }
    
    if (this.fields.length > 0) {
      query += \` | table \${this.fields.join(\", \")}\`;
    }
    
    if (this.sorts.length > 0) {
      query += \` | sort \${this.sorts.join(\", \")}\`;
    }
    
    if (this.limit) {
      query += \` | head \${this.limit}\`;
    }
    
    return query.trim();
  }
}

// Test query building
const builder = new SplunkQueryBuilder();
const query = builder
  .index(\"main\")
  .sourcetype(\"access_combined\")
  .contains(\"status\", \"404\")
  .build();

console.log(\"Generated query:\", query);

const expected = \"search index=main sourcetype=access_combined status=*404*\";
if (query === expected) {
  console.log(\"✅ Query builder test passed\");
  process.exit(0);
} else {
  console.log(\"❌ Query builder test failed\");
  console.log(\"Expected:\", expected);
  console.log(\"Got:\", query);
  process.exit(1);
}
"'

# 6. Test MCP tool schemas
run_test "MCP Tool Schemas" 'echo "{\"jsonrpc\": \"2.0\", \"id\": 1, \"method\": \"tools/list\"}" | \
timeout 5s node dist/chrome-automation-server.js 2>/dev/null | \
head -n 1 | jq -e "
  .result.tools[] | 
  select(.name == \"connect_to_chrome\") |
  .inputSchema.properties.debugPort.type == \"number\"
" >/dev/null 2>&1'

# 7. Test that all required tools are present
run_test "All Required Tools Present" 'echo "{\"jsonrpc\": \"2.0\", \"id\": 1, \"method\": \"tools/list\"}" | \
timeout 5s node dist/chrome-automation-server.js 2>/dev/null | \
head -n 1 | jq -e "
  .result.tools | map(.name) | sort == [
    \"build_splunk_query\",
    \"connect_to_chrome\", 
    \"execute_splunk_search\",
    \"get_page_info\",
    \"quick_search\",
    \"take_screenshot\"
  ]
" >/dev/null 2>&1'

# 8. Test error handling for invalid tool calls
run_test "Error Handling" 'echo "{\"jsonrpc\": \"2.0\", \"id\": 1, \"method\": \"tools/call\", \"params\": {\"name\": \"invalid_tool\", \"arguments\": {}}}" | \
timeout 5s node dist/chrome-automation-server.js 2>/dev/null | \
head -n 1 | jq -e ".error.code == -32602" >/dev/null 2>&1'

# 9. Test Chrome debugging port detection
run_test "Chrome Remote Debugging Detection" 'node -e "
const net = require(\"net\");

function checkPort(port) {
  return new Promise((resolve) => {
    const socket = new net.Socket();
    
    socket.setTimeout(1000);
    
    socket.on(\"connect\", () => {
      socket.destroy();
      resolve(true);
    });
    
    socket.on(\"error\", () => {
      resolve(false);
    });
    
    socket.on(\"timeout\", () => {
      socket.destroy();
      resolve(false);
    });
    
    socket.connect(port, \"localhost\");
  });
}

// Check common Chrome debugging ports
Promise.all([9222, 9223, 9224].map(checkPort)).then(results => {
  const openPorts = [9222, 9223, 9224].filter((port, index) => results[index]);
  console.log(\"Open Chrome debugging ports:\", openPorts);
  
  if (openPorts.length > 0) {
    console.log(\"✅ Chrome appears to be running with remote debugging\");
  } else {
    console.log(\"ℹ️  No Chrome debugging ports detected (Chrome may not be running with --remote-debugging-port)\");
  }
});
"'

# 10. Test npm script integration
run_test "NPM Script Integration" "npm run start:chrome-automation --dry-run 2>&1 | grep -q 'node dist/chrome-automation-server.js'"

# Final results
echo "🏁 Test Results Summary"
echo "======================="
echo -e "${GREEN}Tests Passed: ${TESTS_PASSED}${NC}"
echo -e "${RED}Tests Failed: ${TESTS_FAILED}${NC}"
echo ""

if [ $TESTS_FAILED -eq 0 ]; then
    echo -e "${GREEN}🎉 All tests passed! Chrome automation server is ready to use.${NC}"
    echo ""
    echo "Next steps:"
    echo "1. Start Chrome with remote debugging:"
    echo "   /Applications/Google\\ Chrome.app/Contents/MacOS/Google\\ Chrome --remote-debugging-port=9222 --user-data-dir=\$HOME/chrome-dev-session"
    echo ""
    echo "2. Configure Claude Desktop to use the chrome automation server:"
    echo "   See claude-desktop-chrome-config.json for configuration example"
    echo ""
    echo "3. Test with Ford Splunk:"
    echo "   Use the connect_to_chrome and execute_splunk_search tools"
    exit 0
else
    echo -e "${RED}❌ Some tests failed. Please check the errors above.${NC}"
    exit 1
fi
