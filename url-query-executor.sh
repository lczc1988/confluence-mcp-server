#!/bin/bash

echo "🚀 Ford Splunk URL查询执行器"
echo "=========================="

# 构建查询URL
QUERY="search index=* authstatuschange"
ENCODED_QUERY=$(echo "$QUERY" | jq -rR @uri)
SID=$(date +%s).$(shuf -i 10000000-99999999 -n 1)
SEARCH_URL="https://splunkcn.ford.com.cn:8000/en-US/app/app_cnccd/search?q=${ENCODED_QUERY}&sid=${SID}&display.page.search.mode=smart&dispatch.sample_ratio=1&earliest=-15m&latest=now"

echo "🔗 查询URL:"
echo "$SEARCH_URL"
echo ""

# 检查Chrome调试端口
if ! lsof -i :9222 >/dev/null 2>&1; then
    echo "❌ Chrome调试端口未开放"
    exit 1
fi

echo "✅ Chrome调试端口已开放"

# 使用我们的Chrome自动化服务器执行查询
echo "🎯 通过Chrome自动化服务器执行查询..."

# 创建临时的查询脚本
cat > /tmp/execute_url_query.json << EOF
{"jsonrpc": "2.0", "id": 1, "method": "tools/call", "params": {"name": "connect_to_chrome", "arguments": {"debugPort": 9222}}}
{"jsonrpc": "2.0", "id": 2, "method": "tools/call", "params": {"name": "get_page_info", "arguments": {}}}
EOF

echo "📍 连接到Chrome并导航..."
(
  echo '{"jsonrpc": "2.0", "id": 1, "method": "tools/call", "params": {"name": "connect_to_chrome", "arguments": {"debugPort": 9222}}}'
  sleep 2
  echo "{\"jsonrpc\": \"2.0\", \"id\": 2, \"method\": \"tools/call\", \"params\": {\"name\": \"execute_splunk_search\", \"arguments\": {\"query\": \"$QUERY\", \"useDirectURL\": true, \"searchURL\": \"$SEARCH_URL\", \"waitForResults\": true, \"timeout\": 60}}}"
) | node dist/chrome-automation-server.js > /tmp/query_results.json 2>/dev/null

echo "📊 查询结果:"
if [ -f /tmp/query_results.json ]; then
    tail -n 1 /tmp/query_results.json | jq . 2>/dev/null || {
        echo "原始结果:"
        tail -n 1 /tmp/query_results.json
    }
else
    echo "❌ 未找到查询结果文件"
fi

echo ""
echo "🎉 URL查询执行完成!"
echo "🔗 直接访问URL: $SEARCH_URL"
