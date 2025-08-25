#!/usr/bin/env node
import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { CallToolRequestSchema, ErrorCode, ListToolsRequestSchema, McpError, } from "@modelcontextprotocol/sdk/types.js";
import { z } from "zod";
import axios from "axios";
// Environment variables configuration
const config = {
    baseUrl: process.env.CONFLUENCE_BASE_URL || "",
    username: process.env.CONFLUENCE_USERNAME || "",
    apiToken: process.env.CONFLUENCE_API_TOKEN || ""
};
// Validate configuration
function validateConfig() {
    if (!config.baseUrl || !config.username || !config.apiToken) {
        throw new Error("Missing required environment variables: CONFLUENCE_BASE_URL, CONFLUENCE_USERNAME, CONFLUENCE_API_TOKEN");
    }
}
// Create axios instance for Confluence API
function createAxiosInstance() {
    return axios.create({
        baseURL: `${config.baseUrl}/rest/api`,
        auth: {
            username: config.username,
            password: config.apiToken
        },
        headers: {
            'Accept': 'application/json',
            'Content-Type': 'application/json'
        }
    });
}
// Zod schemas for tool arguments
const GetPageSchema = z.object({
    pageId: z.string().describe("The ID of the page to retrieve"),
    expand: z.string().optional().describe("Comma-separated list of properties to expand (e.g., 'body.storage,version')")
});
const SearchPagesSchema = z.object({
    cql: z.string().describe("Confluence Query Language (CQL) query string"),
    limit: z.number().optional().default(10).describe("Maximum number of results to return")
});
const CreatePageSchema = z.object({
    spaceKey: z.string().describe("The key of the space to create the page in"),
    title: z.string().describe("The title of the new page"),
    content: z.string().describe("The content of the page in storage format (HTML)"),
    parentId: z.string().optional().describe("Optional parent page ID")
});
const UpdatePageSchema = z.object({
    pageId: z.string().describe("The ID of the page to update"),
    title: z.string().describe("The new title for the page"),
    content: z.string().describe("The new content in storage format (HTML)"),
    versionNumber: z.number().describe("The current version number of the page")
});
const DeletePageSchema = z.object({
    pageId: z.string().describe("The ID of the page to delete")
});
const GetSpaceSchema = z.object({
    spaceKey: z.string().describe("The key of the space to retrieve"),
    expand: z.string().optional().describe("Comma-separated list of properties to expand")
});
const ListSpacesSchema = z.object({
    limit: z.number().optional().default(10).describe("Maximum number of spaces to return"),
    start: z.number().optional().default(0).describe("Starting index for pagination")
});
// Initialize the server
const server = new Server({
    name: "confluence-mcp-server",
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
                name: "get_page",
                description: "Get a Confluence page by ID",
                inputSchema: GetPageSchema,
            },
            {
                name: "search_pages",
                description: "Search for Confluence pages using CQL (Confluence Query Language)",
                inputSchema: SearchPagesSchema,
            },
            {
                name: "create_page",
                description: "Create a new Confluence page",
                inputSchema: CreatePageSchema,
            },
            {
                name: "update_page",
                description: "Update an existing Confluence page",
                inputSchema: UpdatePageSchema,
            },
            {
                name: "delete_page",
                description: "Delete a Confluence page",
                inputSchema: DeletePageSchema,
            },
            {
                name: "get_space",
                description: "Get information about a Confluence space",
                inputSchema: GetSpaceSchema,
            },
            {
                name: "list_spaces",
                description: "List all Confluence spaces",
                inputSchema: ListSpacesSchema,
            }
        ],
    };
});
// Handle tool execution
server.setRequestHandler(CallToolRequestSchema, async (request) => {
    const { name, arguments: args } = request.params;
    try {
        validateConfig();
        const api = createAxiosInstance();
        switch (name) {
            case "get_page": {
                const { pageId, expand } = GetPageSchema.parse(args);
                const params = {};
                if (expand) {
                    params.expand = expand;
                }
                const response = await api.get(`/content/${pageId}`, { params });
                return {
                    content: [
                        {
                            type: "text",
                            text: JSON.stringify(response.data, null, 2),
                        },
                    ],
                };
            }
            case "search_pages": {
                const { cql, limit } = SearchPagesSchema.parse(args);
                const response = await api.get('/content/search', {
                    params: {
                        cql,
                        limit,
                        expand: 'body.view,space,version'
                    }
                });
                return {
                    content: [
                        {
                            type: "text",
                            text: JSON.stringify(response.data, null, 2),
                        },
                    ],
                };
            }
            case "create_page": {
                const { spaceKey, title, content, parentId } = CreatePageSchema.parse(args);
                const pageData = {
                    type: "page",
                    title,
                    space: {
                        key: spaceKey
                    },
                    body: {
                        storage: {
                            value: content,
                            representation: "storage"
                        }
                    }
                };
                if (parentId) {
                    pageData.ancestors = [{ id: parentId }];
                }
                const response = await api.post('/content', pageData);
                return {
                    content: [
                        {
                            type: "text",
                            text: JSON.stringify(response.data, null, 2),
                        },
                    ],
                };
            }
            case "update_page": {
                const { pageId, title, content, versionNumber } = UpdatePageSchema.parse(args);
                const updateData = {
                    version: {
                        number: versionNumber + 1
                    },
                    title,
                    type: "page",
                    body: {
                        storage: {
                            value: content,
                            representation: "storage"
                        }
                    }
                };
                const response = await api.put(`/content/${pageId}`, updateData);
                return {
                    content: [
                        {
                            type: "text",
                            text: JSON.stringify(response.data, null, 2),
                        },
                    ],
                };
            }
            case "delete_page": {
                const { pageId } = DeletePageSchema.parse(args);
                const response = await api.delete(`/content/${pageId}`);
                return {
                    content: [
                        {
                            type: "text",
                            text: `Page ${pageId} deleted successfully. Status: ${response.status}`,
                        },
                    ],
                };
            }
            case "get_space": {
                const { spaceKey, expand } = GetSpaceSchema.parse(args);
                const params = {};
                if (expand) {
                    params.expand = expand;
                }
                const response = await api.get(`/space/${spaceKey}`, { params });
                return {
                    content: [
                        {
                            type: "text",
                            text: JSON.stringify(response.data, null, 2),
                        },
                    ],
                };
            }
            case "list_spaces": {
                const { limit, start } = ListSpacesSchema.parse(args);
                const response = await api.get('/space', {
                    params: {
                        limit,
                        start,
                        expand: 'description.plain,homepage'
                    }
                });
                return {
                    content: [
                        {
                            type: "text",
                            text: JSON.stringify(response.data, null, 2),
                        },
                    ],
                };
            }
            default:
                throw new McpError(ErrorCode.MethodNotFound, `Unknown tool: ${name}`);
        }
    }
    catch (error) {
        if (error instanceof McpError) {
            throw error;
        }
        if (axios.isAxiosError(error)) {
            throw new McpError(ErrorCode.InternalError, `Confluence API error: ${error.response?.status} - ${error.response?.statusText}\n${JSON.stringify(error.response?.data, null, 2)}`);
        }
        throw new McpError(ErrorCode.InternalError, `Error executing tool: ${error}`);
    }
});
async function main() {
    const transport = new StdioServerTransport();
    await server.connect(transport);
    console.error("Confluence MCP server running on stdio");
}
main().catch((error) => {
    console.error("Server failed to start:", error);
    process.exit(1);
});
//# sourceMappingURL=index.js.map