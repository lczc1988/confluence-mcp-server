# 🚀 GitHub Copilot MCP 快速参考

## 基础语法
```
@mcp [操作] [参数]
```

## 🔥 常用命令

| 操作 | 命令示例 | 描述 |
|------|----------|------|
| **列出空间** | `@mcp list spaces` | 显示所有Confluence空间 |
| **搜索页面** | `@mcp search "关键词"` | 搜索包含关键词的页面 |
| **获取页面** | `@mcp get page:607043116` | 获取指定ID的页面内容 |
| **搜索空间** | `@mcp search "API" in space:CDL` | 在特定空间中搜索 |
| **创建页面** | `@mcp create page in space:CDL title:"标题"` | 创建新页面 |

## ⚡ 快捷操作

```bash
# 🔍 快速搜索
@mcp search "Authorization"

# 📂 查看空间列表  
@mcp list spaces

# 📄 获取页面详情
@mcp get page:607043116

# 🔎 空间内搜索
@mcp search "API" in space:CDL

# ➕ 创建页面
@mcp create page in space:CDL title:"新页面" content:"内容"
```

## 🎯 实用技巧

- **精确搜索**: 使用引号 `@mcp search "exact phrase"`
- **限制结果**: 添加 `limit:10` 参数
- **CQL查询**: `@mcp search cql:"space = CDL and title ~ 'auth*'"`
- **获取完整信息**: `@mcp get page:ID expand:body,version`

## 📋 检查清单

- [ ] VS Code 已重启
- [ ] MCP server 配置正确
- [ ] 环境变量已设置
- [ ] 可以执行 `@mcp list spaces`

## 🆘 需要帮助？
```
@mcp help           # 查看所有命令
@mcp status         # 检查服务器状态
@mcp test          # 测试连接
```
