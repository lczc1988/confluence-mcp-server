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
    searchIndex: process.env.SPLUNK_DEFAULT_INDEX || "main"
};
// Validate configuration
function validateConfig() {
    if (!config.baseUrl || !config.username || !config.password) {
        throw new Error("Missing required environment variables: SPLUNK_BASE_URL, SPLUNK_USERNAME, SPLUNK_PASSWORD");
    }
}
// Create axios instance for Splunk API
function createAxiosInstance() {
    return axios.create({
        baseURL: `${config.baseUrl}/services`,
        auth: {
            username: config.username,
            password: config.password
        },
        headers: {
            'Accept': 'application/json',
            'Content-Type': 'application/x-www-form-urlencoded'
        }
    });
}
// Schema definitions for tool arguments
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
// Splunk API helper functions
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
    name: "splunk-mcp-server",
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
                description: "Search Splunk logs using SPL (Splunk Processing Language)",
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
                description: "Get list of available Splunk indexes",
                inputSchema: {
                    type: "object",
                    properties: {},
                    required: []
                }
            },
            {
                name: "create_alert",
                description: "Create a Splunk alert/saved search",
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
                            description: "Email addresses to send alerts to (comma separated)"
                        }
                    },
                    required: ["name", "search", "cron_schedule"]
                }
            },
            {
                name: "get_alerts",
                description: "Get list of Splunk alerts/saved searches",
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
                            text: `Splunk Search Results:\n\nQuery: ${query}\nTime Range: ${earliest_time || '-1h'} to ${latest_time || 'now'}\nResults Found: ${results.length}\n\n${JSON.stringify(results, null, 2)}`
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
                            text: `Available Splunk Indexes:\n\n${JSON.stringify(indexes, null, 2)}`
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
                            text: `Alert created successfully:\n\nName: ${name}\nSearch: ${search}\nSchedule: ${cron_schedule}\n${description ? `Description: ${description}\n` : ''}${email_to ? `Email: ${email_to}\n` : ''}`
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
                            text: `Splunk Alerts:\n\n${JSON.stringify(alerts, null, 2)}`
                        }
                    ]
                };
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
        console.error("Splunk MCP server running on stdio");
    }
    catch (error) {
        console.error("Failed to start server:", error);
        process.exit(1);
    }
}
if (import.meta.url === `file://${process.argv[1]}`) {
    main();
}
//# sourceMappingURL=splunk-server.js.map