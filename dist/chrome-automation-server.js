#!/usr/bin/env node
import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { CallToolRequestSchema, ListToolsRequestSchema, McpError, ErrorCode, } from '@modelcontextprotocol/sdk/types.js';
import { z } from 'zod';
import puppeteer from 'puppeteer';
import * as path from 'path';
import * as os from 'os';
import { fileURLToPath } from 'url';
import * as cheerio from 'cheerio';
// Chrome user data directory paths for different operating systems
const getChromeUserDataPath = () => {
    const platform = os.platform();
    const home = os.homedir();
    switch (platform) {
        case 'darwin': // macOS
            return path.join(home, 'Library', 'Application Support', 'Google', 'Chrome');
        case 'win32': // Windows
            return path.join(home, 'AppData', 'Local', 'Google', 'Chrome', 'User Data');
        case 'linux': // Linux
            return path.join(home, '.config', 'google-chrome');
        default:
            throw new Error(`Unsupported platform: ${platform}`);
    }
};
// Chrome executable paths for different operating systems
const getChromeExecutablePath = () => {
    const platform = os.platform();
    switch (platform) {
        case 'darwin': // macOS
            return '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
        case 'win32': // Windows
            return 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
        case 'linux': // Linux
            return '/usr/bin/google-chrome';
        default:
            throw new Error(`Unsupported platform: ${platform}`);
    }
};
// Splunk query builder
class SplunkQueryBuilder {
    baseQuery = '';
    index = '';
    timeRange = '';
    filters = [];
    setIndex(index) {
        this.index = index;
        return this;
    }
    setTimeRange(range) {
        this.timeRange = range;
        return this;
    }
    addFilter(field, value, operator = '=') {
        this.filters.push(`${field}${operator}"${value}"`);
        return this;
    }
    addSearch(searchTerm) {
        this.filters.push(`search "${searchTerm}"`);
        return this;
    }
    stats(statsCommand) {
        this.filters.push(`| stats ${statsCommand}`);
        return this;
    }
    sort(field, direction = 'desc') {
        this.filters.push(`| sort ${direction === 'desc' ? '-' : ''}${field}`);
        return this;
    }
    head(count = 100) {
        this.filters.push(`| head ${count}`);
        return this;
    }
    build() {
        let query = '';
        if (this.index) {
            query += `index=${this.index} `;
        }
        if (this.timeRange) {
            query += this.timeRange + ' ';
        }
        if (this.filters.length > 0) {
            query += this.filters.join(' ');
        }
        return query.trim() || '*';
    }
}
// Chrome browser manager
class ChromeBrowserManager {
    browser = null;
    page = null;
    async connectToExistingChrome() {
        try {
            // First try to connect to an existing Chrome instance
            this.browser = await puppeteer.connect({
                browserURL: 'http://localhost:9222',
                defaultViewport: null,
            });
            console.log('Connected to existing Chrome instance');
        }
        catch (error) {
            console.log('Could not connect to existing Chrome, launching new instance with user data...');
            // Launch Chrome with existing user data
            this.browser = await puppeteer.launch({
                headless: false,
                userDataDir: getChromeUserDataPath(),
                executablePath: getChromeExecutablePath(),
                args: [
                    '--remote-debugging-port=9222',
                    '--no-first-run',
                    '--no-default-browser-check',
                    '--disable-web-security',
                    '--disable-features=VizDisplayCompositor',
                ],
                defaultViewport: null,
            });
        }
        // Get or create a page
        const pages = await this.browser.pages();
        if (pages.length > 0) {
            this.page = pages[0];
        }
        else {
            this.page = await this.browser.newPage();
        }
        // Set user agent to look like a real browser
        await this.page.setUserAgent('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36');
    }
    async navigateToSplunk(baseUrl) {
        if (!this.page) {
            throw new Error('Browser not connected');
        }
        console.log(`Navigating to ${baseUrl}`);
        await this.page.goto(baseUrl, { waitUntil: 'networkidle2', timeout: 30000 });
        // Wait for Splunk to load
        await this.page.waitForSelector('body', { timeout: 5000 }).catch(() => { });
        await new Promise(resolve => setTimeout(resolve, 3000));
    }
    async executeSearch(query) {
        if (!this.page) {
            throw new Error('Browser not connected');
        }
        try {
            // Navigate to search app if not already there
            const currentUrl = this.page.url();
            if (!currentUrl.includes('/app/search')) {
                await this.page.goto(currentUrl.replace(/\/app\/[^\/]*/, '/app/search'), {
                    waitUntil: 'networkidle2'
                });
            }
            // Wait for search interface to load
            await this.page.waitForSelector('textarea[data-test="search-input"], .search-field textarea, #search-input', {
                timeout: 10000
            });
            // Clear any existing search
            const searchInput = await this.page.$('textarea[data-test="search-input"]') ||
                await this.page.$('.search-field textarea') ||
                await this.page.$('#search-input');
            if (!searchInput) {
                throw new Error('Could not find search input field');
            }
            // Clear and enter the search query
            await searchInput.click({ clickCount: 3 }); // Select all text
            await searchInput.type(query);
            // Submit the search
            const searchButton = await this.page.$('button[data-test="search-button"]') ||
                await this.page.$('.search-button') ||
                await this.page.$('button[type="submit"]');
            if (searchButton) {
                await searchButton.click();
            }
            else {
                // Fallback: press Enter
                await searchInput.press('Enter');
            }
            // Wait for search to start
            await new Promise(resolve => setTimeout(resolve, 2000));
            // Wait for results to load (look for either results table or "No results found")
            try {
                await this.page.waitForSelector('.results-table, .search-results-table, .events-results-table, .no-results, [data-test="search-results"]', { timeout: 30000 });
            }
            catch (error) {
                console.log('Results selector not found, continuing anyway...');
            }
            // Wait a bit more for data to load
            await new Promise(resolve => setTimeout(resolve, 3000));
            // Extract search results
            return await this.extractSearchResults();
        }
        catch (error) {
            console.error('Error executing search:', error);
            throw error;
        }
    }
    async extractSearchResults() {
        if (!this.page) {
            throw new Error('Browser not connected');
        }
        try {
            // Get page content for analysis
            const pageContent = await this.page.content();
            // Extract search statistics
            const stats = await this.page.evaluate(() => {
                // Look for search stats
                const statsElements = document.querySelectorAll('.search-stats, .search-summary, [data-test="search-stats"]');
                const stats = {};
                statsElements.forEach(el => {
                    const text = el.textContent || '';
                    // Extract event count
                    const eventMatch = text.match(/(\d+(?:,\d+)*)\s*events?/i);
                    if (eventMatch) {
                        stats.eventCount = parseInt(eventMatch[1].replace(/,/g, ''));
                    }
                    // Extract time range
                    const timeMatch = text.match(/in\s*([\d.]+)\s*seconds?/i);
                    if (timeMatch) {
                        stats.searchTime = parseFloat(timeMatch[1]);
                    }
                });
                return stats;
            });
            // Extract table data
            const tableData = await this.page.evaluate(() => {
                const tables = document.querySelectorAll('table');
                const results = [];
                tables.forEach(table => {
                    const headers = [];
                    const rows = [];
                    // Get headers
                    const headerCells = table.querySelectorAll('th');
                    headerCells.forEach(th => {
                        headers.push(th.textContent?.trim() || '');
                    });
                    // Get data rows
                    const bodyRows = table.querySelectorAll('tbody tr');
                    bodyRows.forEach(tr => {
                        const cells = tr.querySelectorAll('td');
                        const row = {};
                        cells.forEach((td, index) => {
                            const header = headers[index] || `col_${index}`;
                            row[header] = td.textContent?.trim() || '';
                        });
                        if (Object.keys(row).length > 0) {
                            rows.push(row);
                        }
                    });
                    if (headers.length > 0 && rows.length > 0) {
                        results.push({
                            headers,
                            rows,
                            rowCount: rows.length
                        });
                    }
                });
                return results;
            });
            // Extract raw events if available
            const events = await this.page.evaluate(() => {
                const eventElements = document.querySelectorAll('.event-detail, .event-raw, .event-text');
                return Array.from(eventElements).map(el => el.textContent?.trim()).filter(text => text);
            });
            // Get current URL and page title
            const url = this.page.url();
            const title = await this.page.title();
            return {
                url,
                title,
                searchStats: stats,
                tables: tableData,
                events: events.length > 0 ? events.slice(0, 50) : [], // Limit events to first 50
                extractedAt: new Date().toISOString(),
                pageContentLength: pageContent.length
            };
        }
        catch (error) {
            console.error('Error extracting results:', error);
            return {
                error: error instanceof Error ? error.message : 'Unknown error',
                extractedAt: new Date().toISOString()
            };
        }
    }
    async takeScreenshot() {
        if (!this.page) {
            throw new Error('Browser not connected');
        }
        const screenshot = await this.page.screenshot({
            encoding: 'base64',
            fullPage: false,
        });
        return `data:image/png;base64,${screenshot}`;
    }
    async getCurrentPageInfo() {
        if (!this.page) {
            throw new Error('Browser not connected');
        }
        return {
            url: this.page.url(),
            title: await this.page.title(),
            timestamp: new Date().toISOString(),
        };
    }
    async closeBrowser() {
        if (this.browser) {
            // Don't actually close the browser since user might be using it
            // Just disconnect from it
            await this.browser.disconnect();
            this.browser = null;
            this.page = null;
        }
    }
}
// Ford Splunk HTML分析器
class FordSplunkHTMLAnalyzer {
    // 分析查询结果HTML
    analyzeQueryResults(htmlContent) {
        const $ = cheerio.load(htmlContent);
        const results = {
            events: this.extractEvents($),
            tableData: this.extractTableData($),
            stats: this.extractStatistics($),
            timestamp: new Date().toISOString()
        };
        return results;
    }
    // 提取事件数据
    extractEvents($) {
        const events = [];
        // 尝试多种Splunk事件提取方式
        const eventSelectors = [
            'table.results-table tbody tr',
            '.events-results .event-row',
            '[data-test="event-row"]',
            'table tr:not(:first-child)',
            '.search-results tbody tr'
        ];
        for (const selector of eventSelectors) {
            const elements = $(selector);
            if (elements.length > 0) {
                elements.each((i, el) => {
                    const $el = $(el);
                    const eventData = {};
                    // 从表格行提取字段
                    $el.find('td').each((j, td) => {
                        const $td = $(td);
                        const text = $td.text().trim();
                        const headerText = $('table th').eq(j).text().trim() || `field_${j}`;
                        if (text) {
                            eventData[headerText] = text;
                        }
                    });
                    if (Object.keys(eventData).length > 0) {
                        events.push({
                            index: i,
                            fields: eventData,
                            rawText: $el.text().trim()
                        });
                    }
                });
                if (events.length > 0)
                    break; // 找到数据就停止
            }
        }
        return events.slice(0, 100); // 限制结果数量
    }
    // 提取表格数据
    extractTableData($) {
        const tables = [];
        $('table').each((i, table) => {
            const $table = $(table);
            const tableInfo = {
                index: i,
                headers: [],
                rows: []
            };
            // 提取表头
            $table.find('th, thead td').each((j, header) => {
                tableInfo.headers.push($(header).text().trim());
            });
            // 提取行数据
            $table.find('tbody tr, tr').slice(1).each((k, row) => {
                const $row = $(row);
                const rowData = [];
                $row.find('td').each((l, cell) => {
                    rowData.push($(cell).text().trim());
                });
                if (rowData.length > 0) {
                    tableInfo.rows.push(rowData);
                }
            });
            if (tableInfo.headers.length > 0 || tableInfo.rows.length > 0) {
                tables.push(tableInfo);
            }
        });
        return tables;
    }
    // 提取统计信息
    extractStatistics($) {
        const stats = {};
        // 查找事件计数
        const countSelectors = [
            '[data-test*="event-count"]',
            '.job-inspector-panel .count',
            '[class*="event-count"]',
            '.search-job-content [class*="count"]'
        ];
        countSelectors.forEach(selector => {
            $(selector).each((i, el) => {
                const $el = $(el);
                const text = $el.text().trim();
                if (/\d+/.test(text)) {
                    stats.eventCount = text.match(/\d+/)?.[0];
                }
            });
        });
        // 查找执行时间
        $('[class*="duration"], [class*="time"]').each((i, el) => {
            const $el = $(el);
            const text = $el.text().trim();
            if (text.includes('s') || text.includes('ms')) {
                stats.duration = text;
            }
        });
        return stats;
    }
}
// 创建HTML分析器实例
const htmlAnalyzer = new FordSplunkHTMLAnalyzer();
// Initialize the Chrome browser manager
const chromeManager = new ChromeBrowserManager();
// Define tool schemas
const connectToChromeSchema = z.object({
    baseUrl: z.string().optional().describe('Ford Splunk base URL (e.g., https://splunk.ford.com)')
});
const executeSplunkSearchSchema = z.object({
    query: z.string().describe('Splunk search query to execute'),
    baseUrl: z.string().optional().describe('Ford Splunk base URL if not already connected')
});
const buildQuerySchema = z.object({
    index: z.string().optional().describe('Splunk index to search (e.g., main, security, application)'),
    timeRange: z.string().optional().describe('Time range (e.g., "earliest=-1h", "earliest=-24h@h latest=@h")'),
    searchTerms: z.array(z.string()).optional().describe('Search terms to include'),
    filters: z.array(z.object({
        field: z.string(),
        value: z.string(),
        operator: z.string().optional()
    })).optional().describe('Field filters'),
    stats: z.string().optional().describe('Statistics command (e.g., "count by source")'),
    sort: z.object({
        field: z.string(),
        direction: z.enum(['asc', 'desc']).optional()
    }).optional().describe('Sort configuration'),
    limit: z.number().optional().describe('Limit results (head command)')
});
const quickSearchSchema = z.object({
    searchType: z.enum(['errors', 'failed_logins', 'system_performance', 'security_events', 'application_logs', 'custom']),
    customQuery: z.string().optional().describe('Custom query if searchType is "custom"'),
    timeRange: z.string().optional().describe('Time range (default: -1h)'),
    index: z.string().optional().describe('Specific index to search')
});
// Define tools
const tools = [
    {
        name: 'connect_to_chrome',
        description: 'Connect to existing Chrome browser session and optionally navigate to Ford Splunk',
        inputSchema: {
            type: 'object',
            properties: {
                baseUrl: {
                    type: 'string',
                    description: 'Ford Splunk base URL (e.g., https://splunk.ford.com)'
                }
            },
            additionalProperties: false
        },
    },
    {
        name: 'execute_splunk_search',
        description: 'Execute a Splunk search query in the connected Chrome browser',
        inputSchema: {
            type: 'object',
            properties: {
                query: {
                    type: 'string',
                    description: 'Splunk search query to execute'
                },
                baseUrl: {
                    type: 'string',
                    description: 'Ford Splunk base URL if not already connected'
                }
            },
            required: ['query'],
            additionalProperties: false
        },
    },
    {
        name: 'build_splunk_query',
        description: 'Build a Splunk query using structured parameters',
        inputSchema: {
            type: 'object',
            properties: {
                index: {
                    type: 'string',
                    description: 'Splunk index to search (e.g., main, security, application)'
                },
                timeRange: {
                    type: 'string',
                    description: 'Time range (e.g., "earliest=-1h", "earliest=-24h@h latest=@h")'
                },
                searchTerms: {
                    type: 'array',
                    items: { type: 'string' },
                    description: 'Search terms to include'
                },
                filters: {
                    type: 'array',
                    items: {
                        type: 'object',
                        properties: {
                            field: { type: 'string' },
                            value: { type: 'string' },
                            operator: { type: 'string' }
                        },
                        required: ['field', 'value']
                    },
                    description: 'Field filters'
                },
                stats: {
                    type: 'string',
                    description: 'Statistics command (e.g., "count by source")'
                },
                sort: {
                    type: 'object',
                    properties: {
                        field: { type: 'string' },
                        direction: {
                            type: 'string',
                            enum: ['asc', 'desc']
                        }
                    },
                    required: ['field'],
                    description: 'Sort configuration'
                },
                limit: {
                    type: 'number',
                    description: 'Limit results (head command)'
                }
            },
            additionalProperties: false
        },
    },
    {
        name: 'quick_search',
        description: 'Execute common Ford Splunk searches (errors, security events, etc.)',
        inputSchema: {
            type: 'object',
            properties: {
                searchType: {
                    type: 'string',
                    enum: ['errors', 'failed_logins', 'system_performance', 'security_events', 'application_logs', 'custom'],
                    description: 'Type of quick search to execute'
                },
                customQuery: {
                    type: 'string',
                    description: 'Custom query if searchType is "custom"'
                },
                timeRange: {
                    type: 'string',
                    description: 'Time range (default: -1h)'
                },
                index: {
                    type: 'string',
                    description: 'Specific index to search'
                }
            },
            required: ['searchType'],
            additionalProperties: false
        },
    },
    {
        name: 'take_screenshot',
        description: 'Take a screenshot of the current page',
        inputSchema: {
            type: 'object',
            properties: {},
            additionalProperties: false
        },
    },
    {
        name: 'get_page_info',
        description: 'Get current page information (URL, title, etc.)',
        inputSchema: {
            type: 'object',
            properties: {},
            additionalProperties: false
        },
    },
];
// Create server
const server = new Server({
    name: 'chrome-automation-server',
    version: '1.0.0',
    description: 'Chrome browser automation for Ford Splunk with session management and automatic query execution',
}, {
    capabilities: {
        tools: {},
    },
});
// List tools handler
server.setRequestHandler(ListToolsRequestSchema, async () => {
    return { tools };
});
// Call tool handler
server.setRequestHandler(CallToolRequestSchema, async (request) => {
    const { name, arguments: args } = request.params;
    try {
        switch (name) {
            case 'connect_to_chrome': {
                const { baseUrl } = connectToChromeSchema.parse(args);
                await chromeManager.connectToExistingChrome();
                if (baseUrl) {
                    await chromeManager.navigateToSplunk(baseUrl);
                }
                const pageInfo = await chromeManager.getCurrentPageInfo();
                return {
                    content: [
                        {
                            type: 'text',
                            text: JSON.stringify({
                                success: true,
                                message: 'Connected to Chrome browser successfully',
                                pageInfo,
                                instructions: 'You can now execute Splunk searches. Make sure you are logged into Ford Splunk in your browser.',
                            }, null, 2),
                        },
                    ],
                };
            }
            case 'execute_splunk_search': {
                const { query, baseUrl } = executeSplunkSearchSchema.parse(args);
                // Connect if not already connected
                if (!chromeManager['page']) {
                    await chromeManager.connectToExistingChrome();
                    if (baseUrl) {
                        await chromeManager.navigateToSplunk(baseUrl);
                    }
                }
                const results = await chromeManager.executeSearch(query);
                return {
                    content: [
                        {
                            type: 'text',
                            text: JSON.stringify({
                                query,
                                results,
                                timestamp: new Date().toISOString(),
                            }, null, 2),
                        },
                    ],
                };
            }
            case 'build_splunk_query': {
                const { index, timeRange, searchTerms, filters, stats, sort, limit } = buildQuerySchema.parse(args);
                const builder = new SplunkQueryBuilder();
                if (index) {
                    builder.setIndex(index);
                }
                if (timeRange) {
                    builder.setTimeRange(timeRange);
                }
                if (searchTerms) {
                    searchTerms.forEach(term => builder.addSearch(term));
                }
                if (filters) {
                    filters.forEach(filter => builder.addFilter(filter.field, filter.value, filter.operator || '='));
                }
                if (stats) {
                    builder.stats(stats);
                }
                if (sort) {
                    builder.sort(sort.field, sort.direction || 'desc');
                }
                if (limit) {
                    builder.head(limit);
                }
                const query = builder.build();
                return {
                    content: [
                        {
                            type: 'text',
                            text: JSON.stringify({
                                query,
                                parameters: { index, timeRange, searchTerms, filters, stats, sort, limit },
                                instructions: 'Use this query with execute_splunk_search to run the search',
                            }, null, 2),
                        },
                    ],
                };
            }
            case 'quick_search': {
                const { searchType, customQuery, timeRange = '-1h', index } = quickSearchSchema.parse(args);
                let query = '';
                const timeFilter = `earliest=${timeRange}`;
                switch (searchType) {
                    case 'errors':
                        query = `${index ? `index=${index}` : ''} ${timeFilter} (error OR ERROR OR "exception" OR "failed" OR "failure") | head 100`;
                        break;
                    case 'failed_logins':
                        query = `${index ? `index=${index}` : ''} ${timeFilter} (sourcetype=*auth* OR sourcetype=*login*) ("failed" OR "failure" OR "denied" OR "invalid") | stats count by source, user | sort -count`;
                        break;
                    case 'system_performance':
                        query = `${index ? `index=${index}` : ''} ${timeFilter} (sourcetype=*perf* OR sourcetype=*cpu* OR sourcetype=*memory*) | stats avg(cpu_percent) as avg_cpu, max(memory_used) as max_memory by host | sort -avg_cpu`;
                        break;
                    case 'security_events':
                        query = `${index ? `index=${index}` : ''} ${timeFilter} (sourcetype=*security* OR sourcetype=*firewall* OR sourcetype=*ids*) | stats count by source, action | sort -count`;
                        break;
                    case 'application_logs':
                        query = `${index ? `index=${index}` : ''} ${timeFilter} sourcetype=*app* OR sourcetype=*application* | head 100`;
                        break;
                    case 'custom':
                        if (!customQuery) {
                            throw new Error('Custom query is required when searchType is "custom"');
                        }
                        query = `${index ? `index=${index}` : ''} ${timeFilter} ${customQuery}`;
                        break;
                }
                // Execute the search
                if (!chromeManager['page']) {
                    throw new Error('Not connected to Chrome browser. Use connect_to_chrome first.');
                }
                const results = await chromeManager.executeSearch(query);
                return {
                    content: [
                        {
                            type: 'text',
                            text: JSON.stringify({
                                searchType,
                                query,
                                results,
                                timestamp: new Date().toISOString(),
                            }, null, 2),
                        },
                    ],
                };
            }
            case 'take_screenshot': {
                if (!chromeManager['page']) {
                    throw new Error('Not connected to Chrome browser. Use connect_to_chrome first.');
                }
                const screenshot = await chromeManager.takeScreenshot();
                const pageInfo = await chromeManager.getCurrentPageInfo();
                return {
                    content: [
                        {
                            type: 'text',
                            text: JSON.stringify({
                                pageInfo,
                                screenshot: 'Screenshot taken successfully (base64 data available)',
                                timestamp: new Date().toISOString(),
                            }, null, 2),
                        },
                        {
                            type: 'image',
                            data: screenshot,
                            mimeType: 'image/png',
                        },
                    ],
                };
            }
            case 'get_page_info': {
                if (!chromeManager['page']) {
                    throw new Error('Not connected to Chrome browser. Use connect_to_chrome first.');
                }
                const pageInfo = await chromeManager.getCurrentPageInfo();
                return {
                    content: [
                        {
                            type: 'text',
                            text: JSON.stringify(pageInfo, null, 2),
                        },
                    ],
                };
            }
            default:
                throw new McpError(ErrorCode.MethodNotFound, `Tool not found: ${name}`);
        }
    }
    catch (error) {
        if (error instanceof z.ZodError) {
            throw new McpError(ErrorCode.InvalidParams, `Invalid parameters: ${error.errors.map(e => `${e.path.join('.')}: ${e.message}`).join(', ')}`);
        }
        const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
        return {
            content: [
                {
                    type: 'text',
                    text: JSON.stringify({
                        error: errorMessage,
                        timestamp: new Date().toISOString(),
                    }, null, 2),
                },
            ],
            isError: true,
        };
    }
});
// Graceful shutdown
process.on('SIGINT', async () => {
    await chromeManager.closeBrowser();
    await server.close();
    process.exit(0);
});
process.on('SIGTERM', async () => {
    await chromeManager.closeBrowser();
    await server.close();
    process.exit(0);
});
// Start server
async function main() {
    const transport = new StdioServerTransport();
    await server.connect(transport);
    console.error('Chrome Automation MCP Server running...');
}
// ES module entry point check
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
// Check if this script is being run directly
if (import.meta.url === `file://${process.argv[1]}`) {
    main().catch((error) => {
        console.error('Server error:', error);
        process.exit(1);
    });
}
//# sourceMappingURL=chrome-automation-server.js.map