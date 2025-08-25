<!-- Use this file to provide workspace-specific custom instructions to Copilot. For more details, visit https://code.visualstudio.com/docs/copilot/copilot-customization#_use-a-githubcopilotinstructionsmd-file -->

# Confluence MCP Server

This is a Model Context Protocol (MCP) server for Confluence integration. It provides tools to interact with Confluence REST API including:

- Page management (create, read, update, delete)
- Space management and listing
- Content search using CQL (Confluence Query Language)

## Development Guidelines

- Use TypeScript for type safety
- Follow the MCP server patterns from @modelcontextprotocol/sdk
- Use Zod for schema validation of tool arguments
- Handle errors gracefully with proper MCP error responses
- Use axios for HTTP requests to Confluence API

## Key Components

- `src/index.ts` - Main MCP server implementation
- `src/types.ts` - TypeScript type definitions for Confluence API
- Environment variables required: CONFLUENCE_BASE_URL, CONFLUENCE_USERNAME, CONFLUENCE_API_TOKEN

You can find more info and examples at https://modelcontextprotocol.io/llms-full.txt
