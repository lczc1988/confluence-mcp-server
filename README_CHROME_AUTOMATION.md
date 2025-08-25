# Ford Splunk Chrome Automation Suite

A comprehensive Model Context Protocol (MCP) server suite that provides automated browser-based interaction with Ford Splunk, eliminating the need for API tokens while leveraging existing user sessions.

## 🎯 Core Capabilities

### 🔄 **Full Browser Automation**
- Connects to existing Chrome user sessions with Ford SSO authentication
- Automatically navigates Splunk interfaces and executes queries
- Extracts and processes results without manual intervention
- Supports screenshots and page state monitoring

### 🧠 **Intelligent Query Building** 
- Structured query builder with pre-built templates
- Common search patterns for errors, security events, performance metrics
- Dynamic parameter handling for indices, time ranges, and filters

### 📊 **Advanced Data Extraction**
- Parses search results tables automatically  
- Extracts search statistics and metadata
- Handles multiple result formats and layouts
- Provides structured JSON output for further processing

## 🏗️ Architecture Overview

### Server Components

1. **`chrome-automation-server.ts`** - Main automation engine
   - Browser session management
   - Splunk navigation and query execution
   - Real-time result extraction

2. **`splunk-page-extractor.ts`** - Content analysis engine  
   - HTML parsing and data extraction
   - Multiple Splunk page type detection
   - Structured result formatting

3. **`ford-splunk-server.ts`** - Ford-specific optimizations
   - Ford Splunk interface adaptations
   - Enterprise authentication handling
   - Custom query templates for Ford environments

## 🚀 Quick Start

### 1. Installation & Setup

```bash
git clone <repository>
cd confluencemcplocal
npm install
npm run build
```

### 2. Enable Chrome Remote Debugging

#### macOS:
```bash
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --remote-debugging-port=9222 --user-data-dir="$(find ~/Library/Application\ Support/Google/Chrome -name 'Default' -type d | head -1)"
```

#### Windows:
```cmd
"C:\Program Files\Google\Chrome\Application\chrome.exe" --remote-debugging-port=9222 --user-data-dir="%LOCALAPPDATA%\Google\Chrome\User Data"
```

### 3. Configure Claude Desktop

Add to your Claude Desktop MCP configuration:

```json
{
  "mcpServers": {
    "chrome-automation": {
      "command": "/path/to/confluencemcplocal/dist/chrome-automation-server.js",
      "args": []
    }
  }
}
```

### 4. Login to Ford Splunk

1. Open Chrome (with remote debugging enabled)
2. Navigate to your Ford Splunk instance
3. Complete SSO authentication
4. Verify access to Search app

## 💡 Usage Examples

### Basic Connection & Search
```
Please connect to my Chrome browser and navigate to https://splunk.ford.com

Please execute this search: index=main error earliest=-1h | head 50
```

### Advanced Query Building
```
Please build a Splunk query to:
- Search in the "security" index  
- Look for failed login attempts in the last 24 hours
- Group by user and source IP
- Show top 20 results sorted by count
```

### Quick Searches
```
Please run a quick search for system performance issues in the last 4 hours

Please find security events in the firewall logs for today
```

### Investigation Workflows
```
Please investigate application errors:
1. Search for exceptions in the application index for the last 2 hours
2. Take a screenshot of the results
3. Extract the top 10 most frequent error types
```

## 🛠️ Available Tools

| Tool | Description | Key Features |
|------|-------------|--------------|
| `connect_to_chrome` | Browser connection | Session management, navigation |
| `execute_splunk_search` | Query execution | Real-time search, result extraction |
| `build_splunk_query` | Query construction | Structured parameters, templates |
| `quick_search` | Pre-built searches | Common patterns, rapid deployment |
| `take_screenshot` | Visual capture | Page state documentation |
| `get_page_info` | Status monitoring | URL, title, timestamp tracking |

## 🔍 Search Templates

### Security Analysis
- Failed login detection
- Firewall event analysis  
- IDS/IPS alert processing
- User activity monitoring

### Performance Monitoring  
- CPU/Memory utilization
- Application response times
- Network throughput analysis
- System health checks

### Error Investigation
- Exception tracking
- Service failure analysis
- API timeout detection
- Database connectivity issues

### Application Logging
- Service log aggregation
- Transaction tracing
- User journey analysis
- Feature usage statistics

## 📁 Project Structure

```
confluencemcplocal/
├── src/
│   ├── chrome-automation-server.ts     # Main automation engine
│   ├── splunk-page-extractor.ts        # Content extraction
│   ├── ford-splunk-server.ts          # Ford-specific features
│   ├── combined-server.ts              # Multi-service server
│   └── index.ts                        # Confluence integration
├── dist/                               # Compiled JavaScript
├── docs/
│   ├── CHROME_AUTOMATION_GUIDE.md     # Detailed usage guide
│   └── SPLUNK_PAGE_EXTRACTOR_GUIDE.md # Extraction guide
├── test-chrome-automation.sh          # Testing script
└── claude-desktop-chrome-config.json  # Configuration template
```

## 🔧 Configuration Options

### Environment Variables
- `FORD_SPLUNK_BASE_URL` - Default Ford Splunk URL
- `CHROME_USER_DATA_DIR` - Custom Chrome profile path  
- `CHROME_EXECUTABLE_PATH` - Custom Chrome binary location
- `PUPPETEER_SKIP_DOWNLOAD` - Skip Chromium download

### Browser Options
- Remote debugging port (default: 9222)
- User data directory handling
- Headless vs. visible mode
- Custom Chrome flags

## 🚨 Troubleshooting

### Connection Issues
```bash
# Check Chrome debugging status
curl http://localhost:9222/json

# Verify server connectivity  
npm run start:chrome-automation

# Test with manual Chrome start
./test-chrome-automation.sh
```

### Authentication Problems
- Ensure Ford SSO is completed in Chrome
- Verify Splunk access permissions
- Check network connectivity to Ford systems
- Confirm VPN/proxy settings if required

### Query Execution Errors
- Validate Splunk index permissions
- Check time range specifications
- Verify query syntax
- Test with simpler searches first

## 🔒 Security Considerations

- Uses existing browser sessions (no credential storage)
- Respects Ford authentication boundaries  
- Operates within established user permissions
- Remote debugging recommended for dev environments only
- No bypass of existing security controls

## 📈 Performance Optimization

- Connection pooling for multiple queries
- Intelligent page load detection
- Result pagination handling  
- Memory-efficient data extraction
- Configurable timeouts and retries

## 🤝 Contributing

1. Fork the repository
2. Create feature branch (`git checkout -b feature/amazing-feature`)
3. Commit changes (`git commit -m 'Add amazing feature'`)
4. Push to branch (`git push origin feature/amazing-feature`)  
5. Open Pull Request

## 📄 License

This project is licensed under the ISC License - see the LICENSE file for details.

## 🙏 Acknowledgments

- Model Context Protocol (MCP) SDK team
- Puppeteer automation framework
- Ford IT security team for guidance
- Claude Desktop integration platform

---

**Ready to automate your Ford Splunk workflows? Start with the Quick Start guide above!** 🚀
