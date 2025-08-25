#!/bin/bash

# Ford Splunk HTML结构分析工具
echo "🔍 Ford Splunk HTML结构分析"
echo "=========================="

# 首先确保能连接到Chrome
if ! lsof -i :9222 >/dev/null 2>&1; then
    echo "❌ Chrome调试端口未开放，正在启动Chrome..."
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --remote-debugging-port=9222 "https://splunkcn.ford.com.cn:8000/en-US/app/app_cnccd/search" > /dev/null 2>&1 &
    sleep 5
fi

if lsof -i :9222 >/dev/null 2>&1; then
    echo "✅ Chrome调试端口已开放"
    
    # 连接并获取页面结构
    echo ""
    echo "📋 分析Ford Splunk搜索页面HTML结构..."
    
    # 使用我们的页面分析工具
    (
        echo '{"jsonrpc": "2.0", "id": 1, "method": "tools/call", "params": {"name": "connect_to_chrome", "arguments": {"debugPort": 9222}}}'
        sleep 2
        echo '{"jsonrpc": "2.0", "id": 2, "method": "tools/call", "params": {"name": "take_screenshot", "arguments": {"fullPage": false}}}'
    ) | node dist/chrome-automation-server.js 2>/dev/null > /tmp/splunk_analysis.json
    
    echo "📊 页面分析结果："
    tail -n 1 /tmp/splunk_analysis.json | jq '.result.content[0].text' 2>/dev/null || echo "分析失败"
    
else
    echo "❌ 无法启动Chrome调试会话"
fi

echo ""
echo "🎯 下一步：分析HTML结构以优化查询解析"
