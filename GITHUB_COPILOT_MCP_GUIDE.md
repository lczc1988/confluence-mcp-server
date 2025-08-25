# 🤖 GitHub Copilot 与 Confluence MCP Server 交互指南

## 📋 快速开始

### 1. 重启 VS Code
确保 VS Code 重启后 MCP server 被正确加载：
```bash
# 检查 MCP 配置是否正确
cat .vscode/mcp.json
```

### 2. 验证连接
在 GitHub Copilot Chat 中输入：
```
@mcp 测试连接
```

## 🔧 基础语法

### 通用格式
```
@mcp [操作] [参数]
```

### 可用操作
- `list` - 列出空间或页面
- `search` - 搜索内容
- `get` - 获取页面详情
- `create` - 创建新页面
- `update` - 更新页面
- `delete` - 删除页面

## 📚 详细使用示例

### 1. 列出 Confluence 空间
```
# 列出所有空间
@mcp list spaces

# 列出前10个空间
@mcp list spaces limit:10

# 列出特定类型的空间
@mcp list spaces type:global
```

**示例输出预期**:
```
找到 50 个 Confluence 空间：
✅ DA - Accounts & Identity
✅ AeroTools - Aerodynamics Tools  
✅ AC1 - Agile Coaching (Cloud)
✅ AiTriz - AiTriz
...
```

### 2. 搜索页面内容
```
# 搜索包含特定关键词的页面
@mcp search "Authorization"

# 在特定空间中搜索
@mcp search "API" in space:CDL

# 搜索标题包含关键词的页面
@mcp search title:"1.3.1 Authorization"

# 使用CQL查询
@mcp search cql:"space = CDL and title ~ 'auth*'"
```

### 3. 获取页面详情
```
# 通过页面ID获取
@mcp get page:607043116

# 通过空间和标题获取
@mcp get space:CDL title:"1.3.1 Authorization"

# 获取页面内容和版本信息
@mcp get page:607043116 expand:body,version
```

### 4. 获取空间信息
```
# 获取空间详情
@mcp get space:CDL

# 获取空间的主页
@mcp get space:CDL homepage
```

### 5. 创建新页面
```
# 在指定空间创建页面
@mcp create page in space:CDL title:"新功能文档" content:"这是新功能的详细说明"

# 创建子页面
@mcp create page under:607043116 title:"子页面标题" content:"子页面内容"

# 使用Confluence存储格式创建
@mcp create page in space:CDL title:"格式化页面" content:"<p>HTML格式内容</p>"
```

### 6. 更新页面
```
# 更新页面内容
@mcp update page:607043116 content:"更新后的内容"

# 更新页面标题和内容
@mcp update page:607043116 title:"新标题" content:"新内容"

# 追加内容到页面
@mcp update page:607043116 append:"追加的内容"
```

### 7. 删除页面
```
# 删除指定页面
@mcp delete page:607043116

# 确认删除（安全删除）
@mcp delete page:607043116 confirm:yes
```

## 🎯 实际场景示例

### 场景1：查找授权相关文档
```
用户: @mcp search "authorization" in space:CDL
Copilot: 在 Chinese Dev Lab 空间中找到 3 个关于授权的页面：
1. 1.3.1 Authorization - 用户授权流程详细说明
2. 1.3 Auth/De-auth - 授权和去授权流程
3. Authorization Overview - 授权概览文档
```

### 场景2：获取特定技术文档
```
用户: @mcp get page:607043116 并解释主要内容
Copilot: 这是Ford车联网系统的用户授权流程文档。主要包含：
- 首次用户激活流程
- 设备授权步骤  
- 错误代码说明
- API接口详情
[详细内容分析...]
```

### 场景3：创建新的技术文档
```
用户: @mcp create page in space:CDL title:"API集成指南" content:"<h2>概述</h2><p>本文档描述如何集成我们的API...</p>"
Copilot: ✅ 已在 Chinese Dev Lab 空间成功创建页面 "API集成指南"
页面ID: 607043200
页面链接: https://ford.atlassian.net/wiki/spaces/CDL/pages/607043200
```

### 场景4：批量查询空间信息
```
用户: @mcp list spaces 然后告诉我哪些是跟AI相关的
Copilot: 找到以下AI相关的Confluence空间：
🤖 AiTriz - AI创新和TRIZ方法论
🔬 Analytics Enablement COE - 数据分析中心
📊 AV Business Analytics - 自动驾驶业务分析
```

## 🔍 高级查询技巧

### CQL (Confluence Query Language) 示例
```
# 查找最近更新的页面
@mcp search cql:"lastModified >= '2025-01-01'"

# 查找特定作者的页面
@mcp search cql:"creator = 'cliang20@ford.com'"

# 查找包含附件的页面
@mcp search cql:"hasAttachments = true"

# 组合查询
@mcp search cql:"space = CDL and title ~ 'API*' and lastModified >= '2025-01-01'"
```

### 参数组合使用
```
# 获取页面完整信息
@mcp get page:607043116 expand:body.storage,version,space,ancestors

# 限制搜索结果数量
@mcp search "Ford" limit:5 start:0

# 搜索特定空间类型
@mcp list spaces type:personal limit:10
```

## 🚨 错误处理

### 常见错误及解决方案

**错误1: 页面未找到**
```
用户: @mcp get page:999999
Copilot: ❌ 错误：页面 999999 不存在
建议：检查页面ID是否正确，或使用搜索功能找到正确的页面
```

**错误2: 空间不存在**
```
用户: @mcp search "test" in space:INVALID
Copilot: ❌ 错误：空间 INVALID 不存在
建议：使用 @mcp list spaces 查看可用空间
```

**错误3: 权限不足**
```
用户: @mcp delete page:607043116
Copilot: ❌ 错误：没有权限删除此页面
建议：联系页面所有者或管理员获取权限
```

## 💡 最佳实践

### 1. 搜索建议
- 使用具体的关键词而不是泛泛的词语
- 结合空间过滤提高搜索精确度
- 使用引号搜索精确短语

### 2. 页面管理
- 创建页面前先搜索是否已存在类似内容
- 更新页面时提供清晰的版本说明
- 删除页面前确保已备份重要内容

### 3. 批量操作
- 使用limit参数避免一次获取过多数据
- 分批处理大量页面操作
- 使用start参数进行分页查询

## 📞 帮助与支持

### 获取帮助
```
# 查看可用命令
@mcp help

# 查看特定命令帮助
@mcp help search

# 检查MCP服务器状态
@mcp status
```

### 常用快捷命令
```
@mcp spaces          # 快速列出空间
@mcp recent          # 最近更新的页面
@mcp my-pages        # 我创建的页面
@mcp bookmarks       # 我收藏的页面
```

## 🔗 相关链接
- [Confluence REST API 文档](https://developer.atlassian.com/cloud/confluence/rest/v1/)
- [CQL (Confluence Query Language) 指南](https://developer.atlassian.com/server/confluence/advanced-searching-using-cql/)
- [MCP 协议文档](https://modelcontextprotocol.io/)

---
*最后更新: 2025年8月25日*
*如有问题，请联系: cliang20@ford.com*
