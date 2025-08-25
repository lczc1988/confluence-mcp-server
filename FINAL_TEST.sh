#!/bin/bash

# 简化的Ford Splunk查询测试
echo "🎯 Ford Splunk查询系统 - 最终测试"
echo "=================================="

# 确保Chrome在运行
if ! lsof -i :9222 >/dev/null 2>&1; then
    echo "❌ 请先启动Chrome调试模式"
    echo "运行: open -a 'Google Chrome' --args --remote-debugging-port=9222 'https://splunkcn.ford.com.cn:8000/en-US/app/app_cnccd/search'"
    exit 1
fi

echo "✅ Chrome调试端口开放"
echo ""

# 测试连接
echo "🔗 测试连接..."
CONNECTION_RESULT=$(echo '{"jsonrpc": "2.0", "id": 1, "method": "tools/call", "params": {"name": "connect_to_chrome", "arguments": {"debugPort": 9222}}}' | \
    timeout 10s node dist/chrome-automation-server.js 2>/dev/null | tail -1)

if echo "$CONNECTION_RESULT" | grep -q '"success": true'; then
    echo "✅ 连接成功"
    
    # 获取页面信息
    PAGE_URL=$(echo "$CONNECTION_RESULT" | jq -r '.result.content[0].text' | jq -r '.pageInfo.url' 2>/dev/null)
    echo "📍 当前页面: $PAGE_URL"
    
    if [[ "$PAGE_URL" == *"search"* ]]; then
        echo "✅ 在正确的搜索页面"
        echo ""
        echo "🚀 系统就绪！现在您可以执行任何Splunk查询。"
        echo ""
        echo "💡 使用方法："
        echo "echo '{\"jsonrpc\": \"2.0\", \"id\": 1, \"method\": \"tools/call\", \"params\": {\"name\": \"execute_splunk_search\", \"arguments\": {\"query\": \"search index=main | head 5\", \"waitForResults\": true, \"timeout\": 30}}}' | node dist/chrome-automation-server.js"
        echo ""
        echo "📋 查询示例："
        echo "• 基础搜索: search index=main | head 10"
        echo "• 错误搜索: search index=main error | head 5" 
        echo "• 统计查询: search index=main | stats count by sourcetype"
        echo ""
        echo "🎉 完成！传入查询即可获得结果！"
    else
        echo "⚠️  请在Chrome中导航到Splunk搜索页面"
        echo "URL: https://splunkcn.ford.com.cn:8000/en-US/app/app_cnccd/search"
    fi
else
    echo "❌ 连接失败"
    echo "结果: $CONNECTION_RESULT"
fi
