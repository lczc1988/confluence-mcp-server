#!/bin/bash

# Chrome窗口管理脚本 - 解决Chrome消失问题

echo "🚀 Ford Splunk Chrome 窗口管理器"
echo "==============================="

# 检查Chrome调试进程
if lsof -i :9222 >/dev/null 2>&1; then
    echo "✅ Chrome调试会话正在运行"
    
    # 尝试激活现有Chrome窗口
    echo "🔄 激活Chrome窗口..."
    osascript << 'EOF'
try
    tell application "Google Chrome"
        activate
        if (count of windows) > 0 then
            set index of window 1 to 1
        end if
    end tell
on error
    -- Chrome可能已经在运行但没有窗口，创建新窗口
    tell application "Google Chrome"
        activate
        make new window
        set URL of active tab of window 1 to "https://splunkcn.ford.com.cn:8000/en-US/app/search/search"
    end tell
end try
EOF
    
    echo "✅ Chrome窗口已激活"
    
else
    echo "❌ Chrome调试会话未运行，启动新会话..."
    
    # 启动新的Chrome调试会话
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" \
      --remote-debugging-port=9222 \
      --user-data-dir="$HOME/chrome-ford-debug" \
      --no-first-run \
      --disable-default-apps \
      --start-maximized \
      --new-window \
      "https://splunkcn.ford.com.cn:8000/en-US/app/search/search" &
    
    CHROME_PID=$!
    echo "✅ Chrome已启动，PID: $CHROME_PID"
    
    # 等待Chrome完全启动
    echo "⏳ 等待Chrome启动..."
    sleep 5
fi

# 验证连接
echo ""
echo "🔗 验证连接..."
CONNECTION_TEST=$(echo '{"jsonrpc": "2.0", "id": 1, "method": "tools/call", "params": {"name": "connect_to_chrome", "arguments": {"debugPort": 9222}}}' | \
    timeout 10s node dist/chrome-automation-server.js 2>/dev/null | head -n 1)

if echo "$CONNECTION_TEST" | grep -q "success"; then
    echo "✅ Chrome连接成功！"
    echo ""
    echo "📋 当前页面信息:"
    echo "$CONNECTION_TEST" | jq -r '.result.content[0].text' | jq '.pageInfo.url, .pageInfo.title'
    
    echo ""
    echo "🎯 现在可以执行查询了！"
    echo ""
    echo "示例查询命令:"
    echo "echo '{\"jsonrpc\": \"2.0\", \"id\": 1, \"method\": \"tools/call\", \"params\": {\"name\": \"execute_splunk_search\", \"arguments\": {\"query\": \"search index=main | head 5\", \"timeout\": 30}}}' | node dist/chrome-automation-server.js"
    
else
    echo "❌ Chrome连接失败"
    echo "请手动检查Chrome窗口是否可见"
fi

echo ""
echo "💡 提示:"
echo "- Chrome窗口应该现在可见了"
echo "- 如果仍然看不到，请按 Cmd+Tab 切换到Chrome"
echo "- 确保导航到 Ford Splunk 的搜索页面"
