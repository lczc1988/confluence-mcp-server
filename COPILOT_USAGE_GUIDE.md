# 如何在GitHub Copilot中使用Confluence MCP Server

## 1. 确保MCP Server配置正确

✅ 你的 `.vscode/mcp.json` 已经配置好了Ford Confluence的连接信息。

## 2. 启用MCP Server

### 步骤1：重启VS Code
- 完全关闭VS Code
- 重新打开工作区：`/Users/chao/Documents/workspace/confluencemcp`

### 步骤2：验证MCP连接
- 打开VS Code的命令面板 (Cmd+Shift+P)
- 输入 "Developer: Reload Window" 来重新加载窗口

## 3. 在GitHub Copilot Chat中使用

现在你可以在GitHub Copilot Chat中使用以下类型的命令：

### 🔍 搜索Confluence页面
```
@workspace 搜索Ford Confluence中包含"API documentation"的页面
```

```
@workspace 使用CQL查询找到最近更新的页面: "lastModified >= -7d"
```

### 📄 获取页面信息
```
@workspace 获取Confluence页面ID为12345的内容
```

```
@workspace 显示页面标题包含"user guide"的页面详情
```

### 📝 创建和编辑页面
```
@workspace 在Ford Confluence的TECH空间创建一个标题为"API集成指南"的新页面
```

```
@workspace 更新页面ID为67890的内容，添加新的章节
```

### 🏢 空间管理
```
@workspace 列出Ford Confluence中的前10个空间
```

```
@workspace 获取TECH空间的详细信息
```

## 4. 高级使用技巧

### CQL查询示例
你可以使用Confluence Query Language (CQL) 进行复杂搜索：

```
@workspace 使用CQL搜索: "space = TECH AND type = page AND title ~ 'API*'"
```

```
@workspace 找到我最近修改的页面: "lastModified by currentUser() AND lastModified >= -30d"
```

### 批量操作
```
@workspace 搜索所有包含"deprecated"的页面，并列出需要更新的内容
```

## 5. 常见问题排查

### 如果MCP Server没有响应：

1. **检查服务器状态**：
   ```bash
   cd /Users/chao/Documents/workspace/confluencemcp
   echo '{}' | node dist/index.js
   ```

2. **重新构建项目**：
   ```bash
   npm run build
   ```

3. **检查日志**：
   - 打开VS Code的输出面板 (View → Output)
   - 选择 "MCP Servers" 或 "GitHub Copilot" 查看错误信息

### 如果认证失败：
- 确认你的API token是否有效
- 检查用户名是否正确（应该是邮箱地址）
- 验证Confluence URL是否可访问

## 6. 实际使用示例

### 示例1：查找特定项目文档
```
在Copilot Chat中输入：
"@workspace 搜索Ford Confluence中关于'electric vehicle'项目的所有文档页面"
```

### 示例2：创建会议记录
```
在Copilot Chat中输入：
"@workspace 在MEETINGS空间创建一个新页面，标题为'2024年8月技术评审会议记录'，包含基本的会议模板"
```

### 示例3：查找最新更新
```
在Copilot Chat中输入：
"@workspace 找到Ford Confluence中过去一周更新的所有技术文档"
```

## 7. 可用的MCP工具

你的Confluence MCP Server提供以下工具：

- **get_page**: 获取特定页面内容
- **search_pages**: 使用CQL搜索页面  
- **create_page**: 创建新页面
- **update_page**: 更新现有页面
- **delete_page**: 删除页面
- **get_space**: 获取空间信息
- **list_spaces**: 列出所有空间

GitHub Copilot会自动选择合适的工具来响应你的请求。

## 开始使用！

现在你可以重启VS Code，然后在GitHub Copilot Chat中尝试上述任何命令。MCP Server会自动处理与Ford Confluence的交互。
