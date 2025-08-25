# 🚀 快速开始指南

## 5分钟设置 Confluence + Splunk MCP 服务器

### 1. 环境配置 (2分钟)
```bash
# 复制环境变量模板
cp .env.example .env

# 编辑 .env 文件，填入你的凭据:
# - Confluence: BASE_URL, USERNAME, API_TOKEN  
# - Splunk: BASE_URL, USERNAME, PASSWORD (标准环境)
# - Ford Splunk: BASE_URL, AUTH_METHOD, API_TOKEN (Ford SSO环境)
```

### 2. 构建和测试 (2分钟)
```bash
# 安装依赖并构建
npm install && npm run build

# 运行集成测试
./integration-test.sh
```

### 3. 开始使用 (1分钟)
```bash
# 启动组合服务器 (推荐)
npm run start:combined

# 或启动单个服务
npm run start:confluence  # 仅Confluence
npm run start:splunk     # 仅Splunk (标准环境)
npm run start:ford-splunk # 仅Ford Splunk (Ford SSO)
```

## 🎯 常用场景

### Confluence使用
- **搜索文档**: `search_confluence_pages` - 使用CQL搜索
- **获取页面**: `get_confluence_page` - 根据ID获取页面详情
- **列出空间**: `list_confluence_spaces` - 查看可用空间

### Splunk使用  
- **搜索日志**: `search_splunk_logs` - 使用SPL查询日志
- **查看索引**: `get_splunk_indexes` - 列出可用索引
- **创建警报**: `create_splunk_alert` - 设置监控警报
- **管理警报**: `get_splunk_alerts` - 查看现有警报

## 🧪 测试工具

```bash
./splunk-quick-test.sh      # 快速连接测试
./ford-splunk-test.sh       # Ford SSO连接测试
./splunk-interactive-test.sh # 交互式测试  
./splunk-demo.sh           # 完整演示场景
./integration-test.sh      # 全面集成测试
```

## 🔧 Claude Desktop 配置

将 `claude-desktop-config-example.json` 的内容复制到你的 Claude Desktop 配置文件中，然后修改路径和凭据。

## 📚 更多资源

- 📖 [完整文档](README.md)
- 🔍 [Splunk集成指南](SPLUNK_INTEGRATION_GUIDE.md)  
- 🏢 [Ford SSO配置指南](FORD_SPLUNK_SSO_GUIDE.md)
- 💡 [SPL查询示例](SPL_QUERY_LIBRARY.md)
- ⚙️ [VS Code任务](.vscode/tasks.json)

## 🆘 故障排除

| 问题 | 解决方案 |
|------|----------|
| 构建失败 | 运行 `npm install` 确保依赖已安装 |
| 连接失败 | 检查 `.env` 文件中的URL和凭据 |
| 权限错误 | 确保用户有相应的访问权限 |
| 超时 | 检查网络连接和服务器状态 |

需要帮助？查看详细文档或运行测试脚本获取更多信息！
