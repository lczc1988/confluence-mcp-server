#!/usr/bin/env node
import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { CallToolRequestSchema, ErrorCode, ListToolsRequestSchema, McpError, } from "@modelcontextprotocol/sdk/types.js";
import * as cheerio from "cheerio";
// Splunk页面提取器 - 分析已打开的Splunk页面内容
class SplunkPageExtractor {
    constructor() {
        console.error("🔍 Splunk页面分析器已启动");
    }
    // 分析搜索结果页面
    extractSearchResults(htmlContent) {
        const $ = cheerio.load(htmlContent);
        const results = [];
        // 提取搜索结果表格
        $('table.results-table tr').each((index, element) => {
            if (index === 0)
                return; // 跳过表头
            const row = {};
            $(element).find('td').each((cellIndex, cell) => {
                const header = $('table.results-table th').eq(cellIndex).text().trim();
                const value = $(cell).text().trim();
                if (header && value) {
                    row[header] = value;
                }
            });
            if (Object.keys(row).length > 0) {
                results.push(row);
            }
        });
        return results;
    }
    // 提取搜索统计信息
    extractSearchStats(htmlContent) {
        const $ = cheerio.load(htmlContent);
        return {
            totalEvents: $('[data-test="search-job-inspector-total-events"]').text().trim() ||
                $('.search-results-count').text().trim() ||
                $('[class*="event-count"]').text().trim(),
            searchTime: $('[data-test="search-job-inspector-search-time"]').text().trim() ||
                $('.search-time').text().trim(),
            searchId: $('[data-test="search-job-inspector-search-id"]').text().trim() ||
                $('.search-id').text().trim()
        };
    }
    // 提取索引信息
    extractIndexInfo(htmlContent) {
        const $ = cheerio.load(htmlContent);
        const indices = [];
        // 从下拉菜单或列表中提取索引
        $('select[name="index"] option, .index-list li, [data-index]').each((index, element) => {
            const indexName = $(element).text().trim() || $(element).attr('data-index');
            if (indexName && indexName !== 'Select Index') {
                indices.push(indexName);
            }
        });
        return indices;
    }
    // 提取应用程序列表
    extractApps(htmlContent) {
        const $ = cheerio.load(htmlContent);
        const apps = [];
        $('.app-listing .app-tile, .app-card').each((index, element) => {
            const appName = $(element).find('.app-name, h3, .title').text().trim();
            const appDescription = $(element).find('.app-description, .description').text().trim();
            const appUrl = $(element).find('a').attr('href');
            if (appName) {
                apps.push({
                    name: appName,
                    description: appDescription,
                    url: appUrl
                });
            }
        });
        return apps;
    }
    // 提取用户权限信息
    extractUserPermissions(htmlContent) {
        const $ = cheerio.load(htmlContent);
        return {
            username: $('.user-name, .current-user').text().trim(),
            roles: $('.user-roles li, .role-list li').map((i, el) => $(el).text().trim()).get(),
            capabilities: $('.capabilities li, .permission-list li').map((i, el) => $(el).text().trim()).get()
        };
    }
    // 提取已保存的搜索
    extractSavedSearches(htmlContent) {
        const $ = cheerio.load(htmlContent);
        const savedSearches = [];
        $('.saved-search-item, .search-list-item').each((index, element) => {
            const name = $(element).find('.search-name, .name').text().trim();
            const description = $(element).find('.search-description, .description').text().trim();
            const lastRun = $(element).find('.last-run, .updated').text().trim();
            if (name) {
                savedSearches.push({
                    name,
                    description,
                    lastRun
                });
            }
        });
        return savedSearches;
    }
}
// MCP工具定义
const server = new Server({
    name: "splunk-page-extractor",
    version: "1.0.0",
}, {
    capabilities: {
        tools: {},
    },
});
const extractor = new SplunkPageExtractor();
// 注册工具
server.setRequestHandler(ListToolsRequestSchema, async () => {
    return {
        tools: [
            {
                name: "extract_search_results",
                description: "从Splunk搜索结果页面HTML中提取搜索结果数据",
                inputSchema: {
                    type: "object",
                    properties: {
                        htmlContent: {
                            type: "string",
                            description: "Splunk搜索结果页面的HTML内容"
                        }
                    },
                    required: ["htmlContent"]
                }
            },
            {
                name: "extract_search_stats",
                description: "从Splunk页面中提取搜索统计信息",
                inputSchema: {
                    type: "object",
                    properties: {
                        htmlContent: {
                            type: "string",
                            description: "Splunk页面的HTML内容"
                        }
                    },
                    required: ["htmlContent"]
                }
            },
            {
                name: "extract_index_info",
                description: "从Splunk页面中提取可用索引信息",
                inputSchema: {
                    type: "object",
                    properties: {
                        htmlContent: {
                            type: "string",
                            description: "Splunk索引页面的HTML内容"
                        }
                    },
                    required: ["htmlContent"]
                }
            },
            {
                name: "extract_apps",
                description: "从Splunk应用程序页面提取应用列表",
                inputSchema: {
                    type: "object",
                    properties: {
                        htmlContent: {
                            type: "string",
                            description: "Splunk应用页面的HTML内容"
                        }
                    },
                    required: ["htmlContent"]
                }
            },
            {
                name: "extract_user_permissions",
                description: "从Splunk用户设置页面提取权限信息",
                inputSchema: {
                    type: "object",
                    properties: {
                        htmlContent: {
                            type: "string",
                            description: "Splunk用户设置页面的HTML内容"
                        }
                    },
                    required: ["htmlContent"]
                }
            },
            {
                name: "extract_saved_searches",
                description: "从Splunk页面提取已保存的搜索列表",
                inputSchema: {
                    type: "object",
                    properties: {
                        htmlContent: {
                            type: "string",
                            description: "Splunk已保存搜索页面的HTML内容"
                        }
                    },
                    required: ["htmlContent"]
                }
            },
            {
                name: "analyze_splunk_page",
                description: "综合分析Splunk页面，自动识别页面类型并提取相关信息",
                inputSchema: {
                    type: "object",
                    properties: {
                        htmlContent: {
                            type: "string",
                            description: "任意Splunk页面的HTML内容"
                        },
                        pageType: {
                            type: "string",
                            description: "页面类型提示 (search, apps, settings, dashboard等)",
                            enum: ["search", "apps", "settings", "dashboard", "auto"]
                        }
                    },
                    required: ["htmlContent"]
                }
            }
        ]
    };
});
// 处理工具调用
server.setRequestHandler(CallToolRequestSchema, async (request) => {
    const { name, arguments: args } = request.params;
    try {
        switch (name) {
            case "extract_search_results": {
                const { htmlContent } = args;
                const results = extractor.extractSearchResults(htmlContent);
                return {
                    content: [
                        {
                            type: "text",
                            text: `找到 ${results.length} 条搜索结果:\n${JSON.stringify(results, null, 2)}`
                        }
                    ]
                };
            }
            case "extract_search_stats": {
                const { htmlContent } = args;
                const stats = extractor.extractSearchStats(htmlContent);
                return {
                    content: [
                        {
                            type: "text",
                            text: `搜索统计信息:\n${JSON.stringify(stats, null, 2)}`
                        }
                    ]
                };
            }
            case "extract_index_info": {
                const { htmlContent } = args;
                const indices = extractor.extractIndexInfo(htmlContent);
                return {
                    content: [
                        {
                            type: "text",
                            text: `可用索引 (${indices.length} 个):\n${indices.join('\n')}`
                        }
                    ]
                };
            }
            case "extract_apps": {
                const { htmlContent } = args;
                const apps = extractor.extractApps(htmlContent);
                return {
                    content: [
                        {
                            type: "text",
                            text: `Splunk应用 (${apps.length} 个):\n${JSON.stringify(apps, null, 2)}`
                        }
                    ]
                };
            }
            case "extract_user_permissions": {
                const { htmlContent } = args;
                const permissions = extractor.extractUserPermissions(htmlContent);
                return {
                    content: [
                        {
                            type: "text",
                            text: `用户权限信息:\n${JSON.stringify(permissions, null, 2)}`
                        }
                    ]
                };
            }
            case "extract_saved_searches": {
                const { htmlContent } = args;
                const searches = extractor.extractSavedSearches(htmlContent);
                return {
                    content: [
                        {
                            type: "text",
                            text: `已保存的搜索 (${searches.length} 个):\n${JSON.stringify(searches, null, 2)}`
                        }
                    ]
                };
            }
            case "analyze_splunk_page": {
                const { htmlContent, pageType = "auto" } = args;
                const $ = cheerio.load(htmlContent);
                const analysis = {
                    pageInfo: {
                        title: $('title').text().trim(),
                        url: $('meta[property="og:url"]').attr('content') || 'unknown'
                    }
                };
                // 自动识别页面类型或根据指定类型分析
                if (pageType === "auto") {
                    // 自动识别
                    if ($('.results-table, .search-results').length > 0) {
                        analysis.searchResults = extractor.extractSearchResults(htmlContent);
                        analysis.searchStats = extractor.extractSearchStats(htmlContent);
                    }
                    if ($('.app-listing, .app-card').length > 0) {
                        analysis.apps = extractor.extractApps(htmlContent);
                    }
                    if ($('.saved-search-item').length > 0) {
                        analysis.savedSearches = extractor.extractSavedSearches(htmlContent);
                    }
                    if ($('[name="index"], .index-list').length > 0) {
                        analysis.indices = extractor.extractIndexInfo(htmlContent);
                    }
                    if ($('.user-name, .current-user').length > 0) {
                        analysis.userPermissions = extractor.extractUserPermissions(htmlContent);
                    }
                }
                else {
                    // 根据指定类型分析
                    switch (pageType) {
                        case "search":
                            analysis.searchResults = extractor.extractSearchResults(htmlContent);
                            analysis.searchStats = extractor.extractSearchStats(htmlContent);
                            break;
                        case "apps":
                            analysis.apps = extractor.extractApps(htmlContent);
                            break;
                        case "settings":
                            analysis.indices = extractor.extractIndexInfo(htmlContent);
                            analysis.userPermissions = extractor.extractUserPermissions(htmlContent);
                            break;
                    }
                }
                return {
                    content: [
                        {
                            type: "text",
                            text: `Splunk页面分析结果:\n${JSON.stringify(analysis, null, 2)}`
                        }
                    ]
                };
            }
            default:
                throw new McpError(ErrorCode.MethodNotFound, `Unknown tool: ${name}`);
        }
    }
    catch (error) {
        console.error(`Error in ${name}:`, error);
        throw new McpError(ErrorCode.InternalError, `Tool execution failed: ${error instanceof Error ? error.message : String(error)}`);
    }
});
// 启动服务器
async function main() {
    const transport = new StdioServerTransport();
    await server.connect(transport);
    console.error("🔍 Splunk页面提取器服务器已启动");
}
if (import.meta.url === `file://${process.argv[1]}`) {
    main().catch((error) => {
        console.error("Server failed to start:", error);
        process.exit(1);
    });
}
//# sourceMappingURL=splunk-page-extractor.js.map