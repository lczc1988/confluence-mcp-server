#!/usr/bin/env node
import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { CallToolRequestSchema, ErrorCode, ListToolsRequestSchema, McpError, } from "@modelcontextprotocol/sdk/types.js";
import { z } from "zod";
import axios from "axios";
// Environment variables configuration
const confluenceConfig = {
    baseUrl: process.env.CONFLUENCE_BASE_URL || "",
    username: process.env.CONFLUENCE_USERNAME || "",
    apiToken: process.env.CONFLUENCE_API_TOKEN || ""
};
const splunkConfig = {
    baseUrl: process.env.SPLUNK_BASE_URL || "",
    username: process.env.SPLUNK_USERNAME || "",
    password: process.env.SPLUNK_PASSWORD || "",
    searchIndex: process.env.SPLUNK_DEFAULT_INDEX || "main"
};
// Validate configurations
function validateConfigs() {
    const confluenceValid = confluenceConfig.baseUrl && confluenceConfig.username && confluenceConfig.apiToken;
    const splunkValid = splunkConfig.baseUrl && splunkConfig.username && splunkConfig.password;
    if (!confluenceValid && !splunkValid) {
        throw new Error("At least one service must be configured. Please set environment variables for Confluence and/or Splunk.");
    }
    console.error(`Services available: ${confluenceValid ? 'Confluence' : ''}${confluenceValid && splunkValid ? ' + ' : ''}${splunkValid ? 'Splunk' : ''}`);
}
// Create axios instances
function createConfluenceAxiosInstance() {
    if (!confluenceConfig.baseUrl)
        return null;
    return axios.create({
        baseURL: `${confluenceConfig.baseUrl}/rest/api`,
        auth: {
            username: confluenceConfig.username,
            password: confluenceConfig.apiToken
        },
        headers: {
            'Accept': 'application/json',
            'Content-Type': 'application/json'
        }
    });
}
function createSplunkAxiosInstance() {
    if (!splunkConfig.baseUrl)
        return null;
    return axios.create({
        baseURL: `${splunkConfig.baseUrl}/services`,
        auth: {
            username: splunkConfig.username,
            password: splunkConfig.password
        },
        headers: {
            'Accept': 'application/json',
            'Content-Type': 'application/x-www-form-urlencoded'
        }
    });
}
// Schema definitions for Confluence tools
const SearchPagesArgsSchema = z.object({
    cql: z.string().describe("CQL (Confluence Query Language) query"),
    limit: z.number().optional().default(25).describe("Maximum number of results (max 100)"),
    start: z.number().optional().default(0).describe("Starting index for pagination"),
    expand: z.string().optional().describe("Comma-separated list of properties to expand")
});
const GetPageArgsSchema = z.object({
    pageId: z.string().describe("The ID of the page to retrieve"),
    expand: z.string().optional().describe("Comma-separated list of properties to expand (e.g., 'body.storage,version')")
});
const CreatePageArgsSchema = z.object({
    spaceKey: z.string().describe("The key of the space where the page will be created"),
    title: z.string().describe("The title of the page"),
    content: z.string().describe("The page content in Confluence storage format (HTML-like markup)"),
    parentId: z.string().optional().describe("The ID of the parent page (optional)")
});
const UpdatePageArgsSchema = z.object({
    pageId: z.string().describe("The ID of the page to update"),
    title: z.string().describe("The new title of the page"),
    content: z.string().describe("The new page content in Confluence storage format"),
    version: z.number().describe("The current version number of the page (increment by 1)")
});
const DeletePageArgsSchema = z.object({
    pageId: z.string().describe("The ID of the page to delete")
});
const ListSpacesArgsSchema = z.object({
    type: z.enum(["global", "personal"]).optional().describe("Filter spaces by type"),
    status: z.enum(["current", "archived"]).optional().describe("Filter spaces by status"),
    limit: z.number().optional().default(25).describe("Maximum number of results")
});
// Schema definitions for Splunk tools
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
// Helper functions for Confluence
async function searchConfluencePages(cql, limit = 25, start = 0, expand) {
    const axiosInstance = createConfluenceAxiosInstance();
    if (!axiosInstance) {
        throw new McpError(ErrorCode.InternalError, "Confluence is not configured");
    }
    try {
        const params = { cql, limit, start };
        if (expand) {
            params.expand = expand;
        }
        const response = await axiosInstance.get('/content/search', { params });
        return response.data;
    }
    catch (error) {
        throw new McpError(ErrorCode.InternalError, `Failed to search Confluence: ${error.response?.data?.message || error.message}`);
    }
}
// Helper functions for Splunk
async function createSplunkSearchJob(query, earliest_time, latest_time, index) {
    const axiosInstance = createSplunkAxiosInstance();
    if (!axiosInstance) {
        throw new McpError(ErrorCode.InternalError, "Splunk is not configured");
    }
    // Prepare search query with index if specified
    let searchQuery = query;
    if (index) {
        searchQuery = `index=${index} ${query}`;
    }
    else if (splunkConfig.searchIndex) {
        searchQuery = `index=${splunkConfig.searchIndex} ${query}`;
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
async function getSplunkSearchResults(sid, maxResults = 100) {
    const axiosInstance = createSplunkAxiosInstance();
    if (!axiosInstance) {
        throw new McpError(ErrorCode.InternalError, "Splunk is not configured");
    }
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
    name: "confluence-splunk-mcp-server",
    version: "0.1.0",
}, {
    capabilities: {
        tools: {},
    },
});
// List available tools
server.setRequestHandler(ListToolsRequestSchema, async () => {
    const tools = [];
    // Add Confluence tools if configured
    if (confluenceConfig.baseUrl && confluenceConfig.username && confluenceConfig.apiToken) {
        tools.push({
            name: "search_confluence_pages",
            description: "Search Confluence pages using CQL (Confluence Query Language)",
            inputSchema: {
                type: "object",
                properties: {
                    cql: {
                        type: "string",
                        description: "CQL query (e.g., 'type=page AND space=MYSPACE AND title~\"keyword\"')"
                    },
                    limit: {
                        type: "number",
                        description: "Maximum number of results (default: 25, max: 100)"
                    },
                    start: {
                        type: "number",
                        description: "Starting index for pagination (default: 0)"
                    },
                    expand: {
                        type: "string",
                        description: "Comma-separated properties to expand (e.g., 'body.storage,version')"
                    }
                },
                required: ["cql"]
            }
        }, {
            name: "get_confluence_page",
            description: "Get a specific Confluence page by ID",
            inputSchema: {
                type: "object",
                properties: {
                    pageId: {
                        type: "string",
                        description: "The ID of the page to retrieve"
                    },
                    expand: {
                        type: "string",
                        description: "Comma-separated properties to expand"
                    }
                },
                required: ["pageId"]
            }
        }, {
            name: "list_confluence_spaces",
            description: "List Confluence spaces",
            inputSchema: {
                type: "object",
                properties: {
                    type: {
                        type: "string",
                        enum: ["global", "personal"],
                        description: "Filter by space type"
                    },
                    status: {
                        type: "string",
                        enum: ["current", "archived"],
                        description: "Filter by space status"
                    },
                    limit: {
                        type: "number",
                        description: "Maximum number of results (default: 25)"
                    }
                },
                required: []
            }
        });
    }
    // Add Splunk tools if configured
    if (splunkConfig.baseUrl && splunkConfig.username && splunkConfig.password) {
        tools.push({
            name: "search_splunk_logs",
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
        }, {
            name: "get_splunk_indexes",
            description: "Get list of available Splunk indexes",
            inputSchema: {
                type: "object",
                properties: {},
                required: []
            }
        }, {
            name: "create_splunk_alert",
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
        }, {
            name: "get_splunk_alerts",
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
        });
    }
    return { tools };
});
// Handle tool calls
server.setRequestHandler(CallToolRequestSchema, async (request) => {
    const { name, arguments: args } = request.params;
    try {
        switch (name) {
            // Confluence tools
            case "search_confluence_pages": {
                const parsedArgs = SearchPagesArgsSchema.parse(args);
                const { cql, limit, start, expand } = parsedArgs;
                const result = await searchConfluencePages(cql, limit, start, expand);
                return {
                    content: [
                        {
                            type: "text",
                            text: `Confluence Search Results:\n\nQuery: ${cql}\nResults Found: ${result.results.length} / ${result.totalSize}\n\n${JSON.stringify(result, null, 2)}`
                        }
                    ]
                };
            }
            case "get_confluence_page": {
                const { pageId, expand } = GetPageArgsSchema.parse(args);
                const axiosInstance = createConfluenceAxiosInstance();
                if (!axiosInstance) {
                    throw new McpError(ErrorCode.InternalError, "Confluence is not configured");
                }
                const params = {};
                if (expand) {
                    params.expand = expand;
                }
                const response = await axiosInstance.get(`/content/${pageId}`, { params });
                return {
                    content: [
                        {
                            type: "text",
                            text: `Confluence Page Details:\n\n${JSON.stringify(response.data, null, 2)}`
                        }
                    ]
                };
            }
            case "list_confluence_spaces": {
                const { type, status, limit } = ListSpacesArgsSchema.parse(args);
                const axiosInstance = createConfluenceAxiosInstance();
                if (!axiosInstance) {
                    throw new McpError(ErrorCode.InternalError, "Confluence is not configured");
                }
                const params = { limit: limit || 25 };
                if (type)
                    params.type = type;
                if (status)
                    params.status = status;
                const response = await axiosInstance.get('/space', { params });
                return {
                    content: [
                        {
                            type: "text",
                            text: `Confluence Spaces:\n\n${JSON.stringify(response.data, null, 2)}`
                        }
                    ]
                };
            }
            // Splunk tools
            case "search_splunk_logs": {
                const { query, earliest_time, latest_time, max_results, index } = SearchLogsArgsSchema.parse(args);
                // Create search job
                const sid = await createSplunkSearchJob(query, earliest_time, latest_time, index);
                // Get results
                const results = await getSplunkSearchResults(sid, max_results);
                return {
                    content: [
                        {
                            type: "text",
                            text: `Splunk Search Results:\n\nQuery: ${query}\nTime Range: ${earliest_time || '-1h'} to ${latest_time || 'now'}\nResults Found: ${results.length}\n\n${JSON.stringify(results, null, 2)}`
                        }
                    ]
                };
            }
            case "get_splunk_indexes": {
                GetIndexesArgsSchema.parse(args);
                const axiosInstance = createSplunkAxiosInstance();
                if (!axiosInstance) {
                    throw new McpError(ErrorCode.InternalError, "Splunk is not configured");
                }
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
            case "create_splunk_alert": {
                const { name, search, cron_schedule, description, email_to } = CreateAlertArgsSchema.parse(args);
                const axiosInstance = createSplunkAxiosInstance();
                if (!axiosInstance) {
                    throw new McpError(ErrorCode.InternalError, "Splunk is not configured");
                }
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
                            text: `Splunk Alert created successfully:\n\nName: ${name}\nSearch: ${search}\nSchedule: ${cron_schedule}\n${description ? `Description: ${description}\n` : ''}${email_to ? `Email: ${email_to}\n` : ''}`
                        }
                    ]
                };
            }
            case "get_splunk_alerts": {
                const { count } = GetAlertsArgsSchema.parse(args);
                const axiosInstance = createSplunkAxiosInstance();
                if (!axiosInstance) {
                    throw new McpError(ErrorCode.InternalError, "Splunk is not configured");
                }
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
        validateConfigs();
        const transport = new StdioServerTransport();
        await server.connect(transport);
        console.error("Combined Confluence + Splunk MCP server running on stdio");
    }
    catch (error) {
        console.error("Failed to start server:", error);
        process.exit(1);
    }
}
if (import.meta.url === `file://${process.argv[1]}`) {
    main();
}
//# sourceMappingURL=combined-server.js.map