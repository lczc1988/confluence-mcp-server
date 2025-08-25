#!/bin/bash

# Splunk页面提取器测试脚本
echo "🔍 Splunk页面提取器测试"
echo "========================"

# 检查构建状态
if [ ! -f "dist/splunk-page-extractor.js" ]; then
    echo "❌ 页面提取器未构建，正在构建..."
    npm run build
fi

echo ""
echo "📋 测试页面提取器功能:"

# 创建测试HTML内容
cat > test-splunk-page.html << 'EOF'
<!DOCTYPE html>
<html>
<head>
    <title>Splunk Search Results</title>
</head>
<body>
    <div class="search-results-count">1,234 events</div>
    <div class="search-time">0.245 seconds</div>
    
    <table class="results-table">
        <tr>
            <th>_time</th>
            <th>host</th>
            <th>source</th>
            <th>_raw</th>
        </tr>
        <tr>
            <td>2024-01-15 10:30:00</td>
            <td>ford-server-01</td>
            <td>/var/log/system.log</td>
            <td>System startup completed successfully</td>
        </tr>
        <tr>
            <td>2024-01-15 10:31:00</td>
            <td>ford-server-02</td>
            <td>/var/log/app.log</td>
            <td>User login: cliang20@ford.com</td>
        </tr>
    </table>
    
    <select name="index">
        <option>Select Index</option>
        <option>main</option>
        <option>ford_security</option>
        <option>ford_application</option>
    </select>
    
    <div class="app-listing">
        <div class="app-card">
            <h3 class="app-name">Ford Security App</h3>
            <div class="app-description">Ford internal security monitoring</div>
            <a href="/en-US/app/ford_security">Open App</a>
        </div>
    </div>
    
    <div class="current-user">cliang20@ford.com</div>
    <div class="user-roles">
        <li>ford_user</li>
        <li>splunk_user</li>
    </div>
</body>
</html>
EOF

# 创建测试脚本
cat > test-extractor.mjs << 'EOF'
import { spawn } from 'child_process';
import { readFileSync } from 'fs';

console.log('🧪 测试页面提取器...');

// 读取测试HTML
const htmlContent = readFileSync('test-splunk-page.html', 'utf8');

// 创建测试消息
const testMessage = {
    jsonrpc: "2.0",
    id: 1,
    method: "tools/call",
    params: {
        name: "analyze_splunk_page",
        arguments: {
            htmlContent: htmlContent,
            pageType: "auto"
        }
    }
};

const server = spawn('node', ['dist/splunk-page-extractor.js'], {
    stdio: ['pipe', 'pipe', 'pipe']
});

let output = '';

server.stdout.on('data', (data) => {
    output += data.toString();
});

server.stderr.on('data', (data) => {
    console.error('服务器消息:', data.toString());
});

server.on('close', (code) => {
    console.log(`\n✅ 服务器已关闭，退出码: ${code}`);
    console.log('\n📊 提取结果:');
    console.log(output);
});

// 发送初始化消息
const initMessage = {
    jsonrpc: "2.0",
    id: 0,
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
        server.stdin.write(JSON.stringify(testMessage) + '\n');
        setTimeout(() => {
            server.stdin.end();
        }, 1000);
    }, 500);
}, 100);
EOF

echo ""
echo "🧪 运行测试..."
node test-extractor.mjs

echo ""
echo "🧹 清理测试文件..."
rm -f test-splunk-page.html test-extractor.mjs

echo ""
echo "✅ 测试完成！"
echo ""
echo "💡 如何使用："
echo "1. 在Ford Splunk中打开任意页面"
echo "2. 复制整个页面HTML（Ctrl+A, Ctrl+C）"
echo "3. 在Claude中使用页面提取器工具分析"
echo ""
echo "📖 详细说明请查看: SPLUNK_PAGE_EXTRACTOR_GUIDE.md"
