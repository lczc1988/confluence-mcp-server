# Chrome Browser Automation Guide for Ford Splunk

This guide explains how to use the Chrome automation MCP server to automatically execute Splunk queries in Ford's Splunk environment using your existing browser session.

## Features

- **Automatic Browser Connection**: Connects to your existing Chrome browser session where you're already logged into Ford Splunk
- **Intelligent Query Building**: Provides structured query building with pre-built templates
- **Automated Search Execution**: Executes queries and extracts results automatically
- **Session Persistence**: Uses your existing login session, no need for API tokens
- **Cross-Platform Support**: Works on macOS, Windows, and Linux

## Prerequisites

1. **Google Chrome Browser**: Must be installed and running
2. **Ford Splunk Access**: You must be logged into Ford Splunk in your Chrome browser
3. **Chrome Remote Debugging** (Optional but recommended): Start Chrome with debugging enabled

## Setup Instructions

### Step 1: Enable Chrome Remote Debugging (Recommended)

To get the best experience, start Chrome with remote debugging enabled:

#### On macOS:
```bash
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --remote-debugging-port=9222 --user-data-dir="$(find ~/Library/Application\ Support/Google/Chrome -name 'Default' -type d | head -1)"
```

#### On Windows:
```cmd
"C:\Program Files\Google\Chrome\Application\chrome.exe" --remote-debugging-port=9222 --user-data-dir="%LOCALAPPDATA%\Google\Chrome\User Data"
```

#### On Linux:
```bash
google-chrome --remote-debugging-port=9222 --user-data-dir="$HOME/.config/google-chrome"
```

### Step 2: Log into Ford Splunk

1. Open your Chrome browser (with remote debugging if enabled)
2. Navigate to your Ford Splunk instance (e.g., `https://splunk.ford.com`)
3. Complete the SSO login process
4. Ensure you can access the Search app

### Step 3: Configure Claude Desktop

Add this configuration to your Claude Desktop MCP settings:

```json
{
  "mcpServers": {
    "chrome-automation": {
      "command": "/Users/chao/Documents/workspace/confluencemcplocal/dist/chrome-automation-server.js",
      "args": []
    }
  }
}
```

## Available Tools

### 1. `connect_to_chrome`
Connects to your existing Chrome browser and optionally navigates to Ford Splunk.

**Parameters:**
- `baseUrl` (optional): Ford Splunk base URL

**Example:**
```
Please connect to my Chrome browser and navigate to https://splunk.ford.com
```

### 2. `execute_splunk_search`
Executes a Splunk search query in the connected browser.

**Parameters:**
- `query`: Splunk search query
- `baseUrl` (optional): Ford Splunk URL if not connected

**Example:**
```
Please execute this Splunk search: index=main error earliest=-1h | head 50
```

### 3. `build_splunk_query`
Builds a Splunk query using structured parameters.

**Parameters:**
- `index`: Splunk index (e.g., "main", "security", "application")
- `timeRange`: Time range (e.g., "earliest=-1h", "earliest=-24h@h latest=@h")
- `searchTerms`: Array of search terms
- `filters`: Array of field filters
- `stats`: Statistics command
- `sort`: Sort configuration
- `limit`: Limit results

**Example:**
```
Please build a Splunk query to:
- Search in the "security" index
- Look for events in the last 24 hours
- Find failed login attempts
- Group by user and count occurrences
- Sort by count descending
- Limit to top 20 results
```

### 4. `quick_search`
Executes common Ford Splunk searches with pre-built templates.

**Search Types:**
- `errors`: Find error messages
- `failed_logins`: Find failed login attempts
- `system_performance`: System performance metrics
- `security_events`: Security-related events
- `application_logs`: Application log entries
- `custom`: Custom search with your own query

**Parameters:**
- `searchType`: One of the search types above
- `customQuery` (optional): Custom query if using "custom" type
- `timeRange` (optional): Time range (default: "-1h")
- `index` (optional): Specific index to search

**Examples:**
```
Please run a quick search for errors in the last 4 hours

Please run a quick search for failed logins in the security index for the last 24 hours

Please run a custom search for "Ford Vehicle API" events in the application logs
```

### 5. `take_screenshot`
Takes a screenshot of the current browser page.

**Example:**
```
Please take a screenshot of the current Splunk page
```

### 6. `get_page_info`
Gets information about the current browser page (URL, title, etc.).

**Example:**
```
What page am I currently on in the browser?
```

## Usage Examples

### Basic Workflow

1. **Connect to Browser:**
```
Please connect to my Chrome browser and navigate to https://splunk.ford.com
```

2. **Execute a Simple Search:**
```
Please search for error messages in the last hour: index=main error earliest=-1h
```

3. **Build and Execute a Complex Query:**
```
Please build a Splunk query to:
- Search in the "application" index
- Look for events in the last 6 hours  
- Find entries containing "API timeout" or "connection failed"
- Group results by source and count occurrences
- Show top 10 results

Then execute this query.
```

### Advanced Queries

1. **Performance Analysis:**
```
Please build and execute a query to analyze system performance:
- Search in the "performance" index
- Last 24 hours
- Find CPU and memory metrics
- Calculate average CPU usage by host
- Sort by highest CPU usage
```

2. **Security Investigation:**
```
Please run a security investigation:
- Search type: security_events
- Time range: last 12 hours
- Index: security
```

3. **Application Error Investigation:**
```
Please investigate application errors:
- Build a query for the "application" index
- Search for "exception", "error", "failed" in the last 2 hours
- Group by application and error type
- Show statistics with count and percentage
```

## Troubleshooting

### Common Issues

1. **"Browser not connected" Error:**
   - Ensure Chrome is running
   - Try starting Chrome with remote debugging enabled
   - Check if Ford Splunk is accessible

2. **"Could not find search input field" Error:**
   - Navigate to the Splunk Search app manually
   - Refresh the page
   - Ensure you're logged in properly

3. **"No results found" for queries that should have results:**
   - Check your time range
   - Verify you have access to the specified index
   - Try a simpler query first

4. **Permission Issues:**
   - Ensure you have proper Splunk permissions
   - Check with your Ford IT team for access requirements

### Best Practices

1. **Start Simple:** Begin with basic searches before building complex queries
2. **Verify Connections:** Always connect to Chrome first
3. **Check Time Ranges:** Ensure your time ranges are appropriate for your data
4. **Use Screenshots:** Take screenshots to verify you're on the right page
5. **Test Permissions:** Verify you can manually access the indices you're searching

## Security Notes

- The tool uses your existing browser session and doesn't store credentials
- All searches are executed through the Splunk web interface you're already logged into  
- The tool doesn't bypass any Ford security controls
- Remote debugging should only be used on trusted development environments

## Support

If you encounter issues:
1. Check the Claude Desktop logs for error details
2. Try manually navigating to the Splunk page first
3. Verify your Ford Splunk access permissions
4. Contact your Ford IT support team for Splunk-specific issues

This automation tool provides a seamless way to execute Splunk queries programmatically while leveraging your existing Ford authentication and permissions.
