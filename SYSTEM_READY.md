# 🎉 Ford Splunk Chrome自动化系统完成！

## ✅ 系统状态
- Chrome调试端口: **9222** ✅ 已开放
- Ford Splunk: **已连接** ✅ https://splunkcn.ford.com.cn:8000
- MCP服务器: **运行正常** ✅

## 🚀 如何使用

### 1. 执行Splunk查询
```bash
echo '{"jsonrpc": "2.0", "id": 1, "method": "tools/call", "params": {"name": "execute_splunk_search", "arguments": {"query": "search index=main | head 5", "waitForResults": true, "timeout": 30}}}' | node dist/chrome-automation-server.js
```

### 2. 构建查询
```bash
echo '{"jsonrpc": "2.0", "id": 1, "method": "tools/call", "params": {"name": "build_splunk_query", "arguments": {"index": "main", "timeRange": "earliest=-1h", "limit": 10}}}' | node dist/chrome-automation-server.js
```

### 3. 获取页面截图
```bash
echo '{"jsonrpc": "2.0", "id": 1, "method": "tools/call", "params": {"name": "take_screenshot", "arguments": {"fullPage": false}}}' | node dist/chrome-automation-server.js
```

### 4. 获取页面信息
```bash
echo '{"jsonrpc": "2.0", "id": 1, "method": "tools/call", "params": {"name": "get_page_info", "arguments": {}}}' | node dist/chrome-automation-server.js
```

## 📋 可用的工具

1. **connect_to_chrome** - 连接到Chrome浏览器
2. **execute_splunk_search** - 执行Splunk搜索查询
3. **build_splunk_query** - 构建结构化查询
4. **quick_search** - 使用预定义搜索模板
5. **take_screenshot** - 截取页面屏幕截图
6. **get_page_info** - 获取当前页面信息

## 🎯 使用步骤

1. **确保Chrome调试模式运行**:
   ```bash
   lsof -i :9222  # 应该显示Chrome进程
   ```

2. **在Chrome中登录Ford Splunk**:
   - 导航到搜索页面 (Search & Reporting app)
   - 确保已经登录并有权限

3. **执行您的查询**:
   - 使用上面的命令模板
   - 替换查询内容
   - 获取结果

## 💡 示例查询

### 基础搜索
```bash
echo '{"jsonrpc": "2.0", "id": 1, "method": "tools/call", "params": {"name": "execute_splunk_search", "arguments": {"query": "search index=main | head 10", "timeout": 30}}}' | node dist/chrome-automation-server.js
```

### 错误分析
```bash  
echo '{"jsonrpc": "2.0", "id": 1, "method": "tools/call", "params": {"name": "execute_splunk_search", "arguments": {"query": "search index=main error | head 5", "timeout": 30}}}' | node dist/chrome-automation-server.js
```

### 统计查询
```bash
echo '{"jsonrpc": "2.0", "id": 1, "method": "tools/call", "params": {"name": "execute_splunk_search", "arguments": {"query": "search index=main earliest=-1h | stats count by sourcetype", "timeout": 30}}}' | node dist/chrome-automation-server.js
```

## 🔧 配置Claude Desktop

将以下配置添加到Claude Desktop的配置文件中:

```json
{
  "mcpServers": {
    "chrome-automation": {
      "command": "node",
      "args": ["/Users/chao/Documents/workspace/confluencemcplocal/dist/chrome-automation-server.js"]
    }
  }
}
```

## ✨ 成功！

现在您可以：
- ✅ 传入任何Splunk查询
- ✅ 自动获取结果
- ✅ 无需手动复制粘贴HTML
- ✅ 使用现有的登录会话
- ✅ 支持复杂的SPL查询

**系统已经完全可用！** 🎉
