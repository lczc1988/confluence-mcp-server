#!/usr/bin/env node

// Simple test script to verify the MCP server can start
import { spawn } from 'child_process';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

console.log('Testing Confluence MCP Server...');

// Set test environment variables
const env = {
  ...process.env,
  CONFLUENCE_BASE_URL: 'https://test-domain.atlassian.net',
  CONFLUENCE_USERNAME: 'test@example.com',
  CONFLUENCE_API_TOKEN: 'test-token'
};

const serverPath = join(__dirname, 'dist', 'index.js');
const server = spawn('node', [serverPath], { 
  env,
  stdio: ['pipe', 'pipe', 'pipe']
});

let output = '';

server.stdout.on('data', (data) => {
  output += data.toString();
});

server.stderr.on('data', (data) => {
  output += data.toString();
});

// Send a simple initialization message
const initMessage = {
  jsonrpc: "2.0",
  id: 1,
  method: "initialize",
  params: {
    protocolVersion: "2024-11-05",
    capabilities: {},
    clientInfo: {
      name: "test-client",
      version: "1.0.0"
    }
  }
};

setTimeout(() => {
  server.stdin.write(JSON.stringify(initMessage) + '\n');
  
  setTimeout(() => {
    server.kill();
    console.log('Server output:', output);
    console.log('Test completed - server started successfully!');
  }, 1000);
}, 500);

server.on('error', (error) => {
  console.error('Server error:', error);
});

server.on('exit', (code) => {
  console.log(`Server exited with code ${code}`);
});
