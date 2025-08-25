#!/bin/bash

echo "🚀 Ford Splunk完整查询演示"
echo "=========================="

# 检查Chrome调试端口
if ! lsof -i :9222 >/dev/null 2>&1; then
    echo "❌ Chrome调试端口未开放。请先运行Chrome。"
    exit 1
fi

echo "✅ Chrome调试端口已开放"
echo ""

# 函数：执行查询
execute_query() {
    local query="$1"
    local description="$2"
    
    echo "🔍 $description"
    echo "📝 查询: $query"
    echo ""
    
    # 创建管道输入
    (
        echo '{"jsonrpc": "2.0", "id": 1, "method": "tools/call", "params": {"name": "connect_to_chrome", "arguments": {"debugPort": 9222}}}'
        sleep 2
        echo "{\"jsonrpc\": \"2.0\", \"id\": 2, \"method\": \"tools/call\", \"params\": {\"name\": \"execute_splunk_search\", \"arguments\": {\"query\": \"$query\", \"waitForResults\": true, \"timeout\": 30}}}"
    ) | node dist/chrome-automation-server.js 2>/dev/null > /tmp/query_result_$$.json
    
    echo "📊 查询结果:"
    tail -n 1 /tmp/query_result_$$.json | jq . 2>/dev/null || {
        echo "原始结果:"
        tail -n 1 /tmp/query_result_$$.json
    }
    echo ""
    echo "----------------------------------------"
    echo ""
    
    # 清理临时文件
    rm -f /tmp/query_result_$$.json
}

# 演示查询
echo "🎯 开始执行演示查询..."
echo ""

# 基础搜索
execute_query "search index=main | head 5" "基础索引搜索（前5条结果）"

# 错误搜索  
execute_query "search index=main error | head 3" "错误日志搜索（前3条结果）"

# 统计查询
execute_query "search index=main | stats count by sourcetype" "按sourcetype统计"

echo "🎉 演示完成！"
echo ""
echo "💡 要执行您自己的查询，请使用以下格式："
echo ""
echo "echo '{\"jsonrpc\": \"2.0\", \"id\": 1, \"method\": \"tools/call\", \"params\": {\"name\": \"execute_splunk_search\", \"arguments\": {\"query\": \"您的查询\", \"waitForResults\": true, \"timeout\": 30}}}' | node dist/chrome-automation-server.js"
