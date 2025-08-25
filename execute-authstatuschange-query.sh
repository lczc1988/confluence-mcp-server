#!/bin/bash

# 执行Ford Splunk查询: index=* authstatuschange
echo "🔍 Ford Splunk查询执行: index=* authstatuschange"
echo "============================================="

QUERY="index=* authstatuschange"

# 步骤1: 启动Chrome调试会话
echo "📋 步骤1: 启动Chrome并连接到Ford Splunk..."

# 清理现有Chrome调试会话
pkill -f 'remote-debugging-port=9222' >/dev/null 2>&1
sleep 2

# 启动Chrome
open -a "Google Chrome" --args --remote-debugging-port=9222 "https://splunkcn.ford.com.cn:8000/en-US/app/app_cnccd/search" &
sleep 5

# 检查Chrome是否启动
if lsof -i :9222 >/dev/null 2>&1; then
    echo "✅ Chrome调试端口已开放"
else
    echo "❌ Chrome启动失败，尝试直接启动..."
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" \
      --remote-debugging-port=9222 \
      --user-data-dir="$HOME/chrome-splunk-query" \
      "https://splunkcn.ford.com.cn:8000/en-US/app/app_cnccd/search" &
    sleep 5
fi

echo ""

# 步骤2: 连接并执行查询
echo "🎯 步骤2: 执行查询..."
echo "查询语句: $QUERY"
echo ""

# 使用管道方式执行查询
(
  echo '{"jsonrpc": "2.0", "id": 1, "method": "tools/call", "params": {"name": "connect_to_chrome", "arguments": {}}}'
  sleep 3
  echo "{\"jsonrpc\": \"2.0\", \"id\": 2, \"method\": \"tools/call\", \"params\": {\"name\": \"execute_splunk_search\", \"arguments\": {\"query\": \"$QUERY\"}}}"
) | timeout 60s node dist/chrome-automation-server.js > /tmp/splunk_query_result.json 2>/dev/null

echo "📊 查询结果分析:"
echo "==============="

if [ -f "/tmp/splunk_query_result.json" ]; then
    # 显示连接结果
    echo "🔗 连接结果:"
    head -n 1 /tmp/splunk_query_result.json | jq '.result.content[0].text' -r 2>/dev/null | head -5
    echo ""
    
    # 显示查询结果
    echo "📈 查询结果:"
    tail -n 1 /tmp/splunk_query_result.json | jq . 2>/dev/null | head -20
    
    # 保存详细结果
    echo ""
    echo "💾 完整结果已保存到: /tmp/splunk_query_result.json"
    echo "📋 查看完整结果: cat /tmp/splunk_query_result.json | jq ."
    
else
    echo "❌ 未找到查询结果文件"
fi

echo ""
echo "🎯 查询 'index=* authstatuschange' 执行完成!"
