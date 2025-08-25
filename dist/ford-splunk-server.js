#!/usr/bin/env node
import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { CallToolRequestSchema, ErrorCode, ListToolsRequestSchema, McpError, } from "@modelcontextprotocol/sdk/types.js";
import { z } from "zod";
import axios from "axios";
// Environment variables configuration
const config = {
    baseUrl: process.env.SPLUNK_BASE_URL || "",
    username: process.env.SPLUNK_USERNAME || "",
    password: process.env.SPLUNK_PASSWORD || "",
    apiToken: process.env.SPLUNK_API_TOKEN || "",
    authToken: process.env.SPLUNK_AUTH_TOKEN || "",
    sessionKey: process.env.SPLUNK_SESSION_KEY || "",
    searchIndex: process.env.SPLUNK_DEFAULT_INDEX || "main",
    authMethod: process.env.SPLUNK_AUTH_METHOD || 'basic'
};
// Validate configuration based on auth method
function validateConfig() {
    if (!config.baseUrl) {
        throw new Error("Missing required environment variable: SPLUNK_BASE_URL");
    }
    switch (config.authMethod) {
        case 'basic':
            if (!config.username || !config.password) {
                throw new Error("For basic auth, SPLUNK_USERNAME and SPLUNK_PASSWORD are required");
            }
            break;
        case 'token':
            if (!config.apiToken && !config.authToken) {
                throw new Error("For token auth, SPLUNK_API_TOKEN or SPLUNK_AUTH_TOKEN is required");
            }
            break;
        case 'session':
            if (!config.sessionKey) {
                throw new Error("For session auth, SPLUNK_SESSION_KEY is required");
            }
            break;
        default:
            throw new Error("Invalid SPLUNK_AUTH_METHOD. Must be 'basic', 'token', or 'session'");
    }
}
// Create axios instance for Splunk API with appropriate auth
function createAxiosInstance() {
    const baseConfig = {
        baseURL: `${config.baseUrl}/services`,
        headers: {
            'Accept': 'application/json',
            'Content-Type': 'application/x-www-form-urlencoded'
        },
        // Disable SSL verification for internal Ford systems (if needed)
        httpsAgent: process.env.SPLUNK_IGNORE_SSL === 'true' ?
            new (require('https').Agent)({ rejectUnauthorized: false }) : undefined
    };
    switch (config.authMethod) {
        case 'basic':
            return axios.create({
                ...baseConfig,
                auth: {
                    username: config.username,
                    password: config.password
                }
            });
        case 'token':
            return axios.create({
                ...baseConfig,
                headers: {
                    ...baseConfig.headers,
                    'Authorization': `Bearer ${config.apiToken || config.authToken}`
                }
            });
        case 'session':
            return axios.create({
                ...baseConfig,
                headers: {
                    ...baseConfig.headers,
                    'Authorization': `Splunk ${config.sessionKey}`
                }
            });
        default:
            throw new Error("Invalid auth method");
    }
}
// Function to get session key for SSO users
async function getSsoSessionKey() {
    if (config.sessionKey) {
        return config.sessionKey;
    }
    // For Ford SSO, you might need to get a session key through a different endpoint
    // This is a placeholder - the actual implementation would depend on Ford's SSO setup
    try {
        const response = await axios.post(`${config.baseUrl}/services/auth/login`, new URLSearchParams({
            username: config.username || '',
            password: config.password || '',
            output_mode: 'json'
        }), {
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded'
            }
        });
        return response.data.sessionKey;
    }
    catch (error) {
        throw new McpError(ErrorCode.InternalError, `Failed to obtain SSO session key: ${error.message}`);
    }
}
// Schema definitions for tool arguments (same as before)
const SearchLogsArgsSchema = z.object({
    query: z.string().describe("Splunk search query (SPL)"),
    earliest_time: z.string().optional().describe("Earliest time for search (e.g., '-1h', '-1d')"),
    latest_time: z.string().optional().describe("Latest time for search (e.g., 'now')"),
    max_results: z.number().optional().default(100).describe("Maximum number of results to return"),
    index: z.string().optional().describe("Splunk index to search (defaults to configured index)")
});
const GetIndexesArgsSchema = z.object({});
const CreateAlertArgsSchema = z.object({
    name: z.string().describe("Alert name"),
    search: z.string().describe("SPL search query for the alert"),
    cron_schedule: z.string().describe("Cron schedule for the alert (e.g., '0 */4 * * *')"),
    description: z.string().optional().describe("Alert description"),
    email_to: z.string().optional().describe("Email addresses to send alerts to")
});
const GetAlertsArgsSchema = z.object({
    count: z.number().optional().default(50).describe("Number of alerts to retrieve")
});
// Test SSO connection
const TestSsoConnectionArgsSchema = z.object({});
// Splunk API helper functions (updated for SSO)
async function createSearchJob(query, earliest_time, latest_time, index) {
    const axiosInstance = createAxiosInstance();
    // Prepare search query with index if specified
    let searchQuery = query;
    if (index) {
        searchQuery = `index=${index} ${query}`;
    }
    else if (config.searchIndex) {
        searchQuery = `index=${config.searchIndex} ${query}`;
    }
    const searchData = new URLSearchParams({
        search: searchQuery,
        earliest_time: earliest_time || '-1h',
        latest_time: latest_time || 'now',
        output_mode: 'json'
    });
    try {
        const response = await axiosInstance.post('/search/jobs', searchData);
        return response.data.sid;
    }
    catch (error) {
        // Enhanced error handling for SSO issues
        if (error.response?.status === 401) {
            throw new McpError(ErrorCode.InternalError, `Authentication failed. Please check your Ford SSO credentials or session token: ${error.message}`);
        }
        throw new McpError(ErrorCode.InternalError, `Failed to create Splunk search job: ${error.message}`);
    }
}
async function getSearchResults(sid, maxResults = 100) {
    const axiosInstance = createAxiosInstance();
    try {
        // Wait for search to complete
        let searchStatus = 'RUNNING';
        let attempts = 0;
        const maxAttempts = 30; // 30 seconds timeout
        while (searchStatus !== 'DONE' && attempts < maxAttempts) {
            const statusResponse = await axiosInstance.get(`/search/jobs/${sid}`, {
                params: { output_mode: 'json' }
            });
            searchStatus = statusResponse.data.entry[0].content.dispatchState;
            if (searchStatus !== 'DONE') {
                await new Promise(resolve => setTimeout(resolve, 1000)); // Wait 1 second
                attempts++;
            }
        }
        if (searchStatus !== 'DONE') {
            throw new Error('Search job timed out');
        }
        // Get search results
        const resultsResponse = await axiosInstance.get(`/search/jobs/${sid}/results`, {
            params: {
                output_mode: 'json',
                count: maxResults
            }
        });
        return resultsResponse.data.results;
    }
    catch (error) {
        throw new McpError(ErrorCode.InternalError, `Failed to get Splunk search results: ${error.message}`);
    }
}
// Create and configure the server
const server = new Server({
    name: "ford-splunk-mcp-server",
    version: "0.1.0",
}, {
    capabilities: {
        tools: {},
    },
});
// List available tools
server.setRequestHandler(ListToolsRequestSchema, async () => {
    return {
        tools: [
            {
                name: "search_logs",
                description: "Search Ford Splunk logs using SPL (Splunk Processing Language)",
                inputSchema: {
                    type: "object",
                    properties: {
                        query: {
                            type: "string",
                            description: "Splunk search query (SPL). Example: 'error OR exception | head 10'"
                        },
                        earliest_time: {
                            type: "string",
                            description: "Earliest time for search (e.g., '-1h', '-1d', '-7d@d')"
                        },
                        latest_time: {
                            type: "string",
                            description: "Latest time for search (e.g., 'now', '@d')"
                        },
                        max_results: {
                            type: "number",
                            description: "Maximum number of results to return (default: 100)"
                        },
                        index: {
                            type: "string",
                            description: "Splunk index to search (optional, uses configured default)"
                        }
                    },
                    required: ["query"]
                }
            },
            {
                name: "get_indexes",
                description: "Get list of available Ford Splunk indexes",
                inputSchema: {
                    type: "object",
                    properties: {},
                    required: []
                }
            },
            {
                name: "create_alert",
                description: "Create a Ford Splunk alert/saved search",
                inputSchema: {
                    type: "object",
                    properties: {
                        name: {
                            type: "string",
                            description: "Alert name (must be unique)"
                        },
                        search: {
                            type: "string",
                            description: "SPL search query for the alert"
                        },
                        cron_schedule: {
                            type: "string",
                            description: "Cron schedule (e.g., '0 */4 * * *' for every 4 hours)"
                        },
                        description: {
                            type: "string",
                            description: "Alert description"
                        },
                        email_to: {
                            type: "string",
                            description: "Ford email addresses to send alerts to (comma separated)"
                        }
                    },
                    required: ["name", "search", "cron_schedule"]
                }
            },
            {
                name: "get_alerts",
                description: "Get list of Ford Splunk alerts/saved searches",
                inputSchema: {
                    type: "object",
                    properties: {
                        count: {
                            type: "number",
                            description: "Number of alerts to retrieve (default: 50)"
                        }
                    },
                    required: []
                }
            },
            {
                name: "test_sso_connection",
                description: "Test Ford SSO connection to Splunk",
                inputSchema: {
                    type: "object",
                    properties: {},
                    required: []
                }
            }
        ],
    };
});
// Handle tool calls
server.setRequestHandler(CallToolRequestSchema, async (request) => {
    const { name, arguments: args } = request.params;
    try {
        switch (name) {
            case "search_logs": {
                const { query, earliest_time, latest_time, max_results, index } = SearchLogsArgsSchema.parse(args);
                // Create search job
                const sid = await createSearchJob(query, earliest_time, latest_time, index);
                // Get results
                const results = await getSearchResults(sid, max_results);
                return {
                    content: [
                        {
                            type: "text",
                            text: `Ford Splunk Search Results:\n\nQuery: ${query}\nTime Range: ${earliest_time || '-1h'} to ${latest_time || 'now'}\nResults Found: ${results.length}\nAuth Method: ${config.authMethod}\n\n${JSON.stringify(results, null, 2)}`
                        }
                    ]
                };
            }
            case "get_indexes": {
                GetIndexesArgsSchema.parse(args);
                const axiosInstance = createAxiosInstance();
                const response = await axiosInstance.get('/data/indexes', {
                    params: { output_mode: 'json', count: 0 }
                });
                const indexes = response.data.entry.map((entry) => ({
                    name: entry.name,
                    totalEventCount: entry.content.totalEventCount,
                    maxDataSize: entry.content.maxDataSize
                }));
                return {
                    content: [
                        {
                            type: "text",
                            text: `Available Ford Splunk Indexes:\n\nAuth Method: ${config.authMethod}\n\n${JSON.stringify(indexes, null, 2)}`
                        }
                    ]
                };
            }
            case "create_alert": {
                const { name, search, cron_schedule, description, email_to } = CreateAlertArgsSchema.parse(args);
                const axiosInstance = createAxiosInstance();
                const alertData = new URLSearchParams({
                    name: name,
                    search: search,
                    'cron_schedule': cron_schedule,
                    ...(description && { description }),
                    ...(email_to && { 'action.email.to': email_to }),
                    ...(email_to && { 'action.email': '1' }),
                    'is_scheduled': '1',
                    output_mode: 'json'
                });
                const response = await axiosInstance.post('/saved/searches', alertData);
                return {
                    content: [
                        {
                            type: "text",
                            text: `Ford Splunk Alert created successfully:\n\nName: ${name}\nSearch: ${search}\nSchedule: ${cron_schedule}\n${description ? `Description: ${description}\n` : ''}${email_to ? `Email: ${email_to}\n` : ''}`
                        }
                    ]
                };
            }
            case "get_alerts": {
                const { count } = GetAlertsArgsSchema.parse(args);
                const axiosInstance = createAxiosInstance();
                const response = await axiosInstance.get('/saved/searches', {
                    params: {
                        output_mode: 'json',
                        count: count,
                        search: 'is_scheduled=1'
                    }
                });
                const alerts = response.data.entry.map((entry) => ({
                    name: entry.name,
                    search: entry.content.search,
                    cron_schedule: entry.content.cron_schedule,
                    description: entry.content.description,
                    is_scheduled: entry.content.is_scheduled,
                    disabled: entry.content.disabled
                }));
                return {
                    content: [
                        {
                            type: "text",
                            text: `Ford Splunk Alerts:\n\n${JSON.stringify(alerts, null, 2)}`
                        }
                    ]
                };
            }
            case "test_sso_connection": {
                TestSsoConnectionArgsSchema.parse(args);
                try {
                    const axiosInstance = createAxiosInstance();
                    // Test connection by getting server info
                    const response = await axiosInstance.get('/server/info', {
                        params: { output_mode: 'json' }
                    });
                    const serverInfo = response.data.entry[0].content;
                    return {
                        content: [
                            {
                                type: "text",
                                text: `Ford SSO Connection Test Successful!\n\nAuth Method: ${config.authMethod}\nServer Version: ${serverInfo.version}\nServer Build: ${serverInfo.build}\nLicense State: ${serverInfo.licenseState}\n\nConnection established successfully with Ford Splunk instance.`
                            }
                        ]
                    };
                }
                catch (error) {
                    return {
                        content: [
                            {
                                type: "text",
                                text: `Ford SSO Connection Test Failed!\n\nAuth Method: ${config.authMethod}\nError: ${error.message}\n\nPlease check your Ford SSO credentials and network connectivity.`
                            }
                        ]
                    };
                }
            }
            default:
                throw new McpError(ErrorCode.MethodNotFound, `Unknown tool: ${name}`);
        }
    }
    catch (error) {
        if (error instanceof z.ZodError) {
            throw new McpError(ErrorCode.InvalidParams, `Invalid parameters: ${error.errors.map(e => `${e.path.join('.')}: ${e.message}`).join(', ')}`);
        }
        throw error;
    }
});
// Start the server
async function main() {
    try {
        validateConfig();
        const transport = new StdioServerTransport();
        await server.connect(transport);
        console.error(`Ford Splunk MCP server running on stdio (Auth: ${config.authMethod})`);
    }
    catch (error) {
        console.error("Failed to start Ford Splunk server:", error);
        process.exit(1);
    }
}
if (import.meta.url === `file://${process.argv[1]}`) {
    main();
}
//# sourceMappingURL=ford-splunk-server.js.map