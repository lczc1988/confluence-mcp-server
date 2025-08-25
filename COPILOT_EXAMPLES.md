# 🎯 GitHub Copilot 与 MCP 实际对话示例

以下是在 VS Code 中使用 GitHub Copilot Chat 与 Confluence MCP Server 交互的实际示例。

## 💬 基础对话示例

### 示例1: 列出空间
```
👤 用户: 帮我列出所有的Confluence空间

🤖 GitHub Copilot: 我来为你列出Ford Confluence中的空间。

[通过MCP调用 list_spaces]

找到以下Confluence空间:
✅ **DA** - Accounts & Identity (平台登录和授权团队)
✅ **AeroTools** - Aerodynamics Tools (空气动力学工具)  
✅ **AC1** - Agile Coaching (Cloud) (敏捷教练团队)
✅ **AiTriz** - AiTriz (AI创新团队)
✅ **ARCH** - Architecture (架构团队)
✅ **CDL** - Chinese Dev Lab (中国开发实验室)

共找到50个空间，以上是前几个主要的团队空间。
```

### 示例2: 搜索特定内容
```
👤 用户: 搜索所有关于"Authorization"的文档

🤖 GitHub Copilot: 我来在Confluence中搜索授权相关的文档。

[通过MCP调用 search_pages with CQL: text ~ "Authorization"]

找到以下授权相关文档:

📄 **1.3.1 Authorization** (CDL空间)
   - 页面ID: 607043116
   - 描述: Ford车联网系统的用户授权流程详细说明
   - 链接: /spaces/CDL/pages/607043116/1.3.1+Authorization

📄 **Authorization Overview** (CDL空间)  
   - 页面ID: 607086857
   - 描述: VSDN授权流程概览
   - 包含PDF文档和联系信息

📄 **Auth/De-auth Process** (CDL空间)
   - 页面ID: 607079761
   - 描述: 授权和去授权的技术流程

这些文档详细说明了Ford车联网的授权机制，包括首用户激活、设备授权、错误代码等。
```

### 示例3: 获取页面详细内容
```
👤 用户: 帮我分析页面607043116的内容，这是什么文档？

🤖 GitHub Copilot: 我来获取并分析这个页面的内容。

[通过MCP调用 get_page with pageId: 607043116]

📋 **页面分析结果**

**页面信息:**
- 标题: 1.3.1 Authorization
- 空间: Chinese Dev Lab (CDL)
- 最后更新: 2025年7月8日 (Charles Liang)
- 版本: 121

**文档内容概要:**
这是Ford车联网系统的**用户授权流程技术文档**，主要包含：

🔑 **核心功能**
- 首次用户激活流程 (扫码激活车辆)
- 百度账号授权登录
- 设备与用户双重授权机制

👥 **负责团队**
- Tech Lead: WCHEN160
- CV集成负责人: CLIANG20  
- Cloud-VSDN团队: uk3@ford.com等

🔧 **技术架构**
- VSDN (Vehicle Services Data Network) - 核心授权服务
- XAPI - API网关层
- CSDN - 客户服务数据网络
- CVAS - 连接车辆应用服务

⚠️ **关键规则**
- 最大并发授权数: 5个
- 24小时内最多拒绝5次
- 命令超时时间: 90秒

这是一个非常详细的技术规范文档，包含了完整的API接口、错误代码和故障处理流程。
```

## 🔍 高级搜索示例

### 示例4: 空间内精确搜索
```
👤 用户: 在CDL空间中搜索所有包含"API"的文档

🤖 GitHub Copilot: 我来在Chinese Dev Lab空间中搜索API相关文档。

[通过MCP调用 search_pages with CQL: space = CDL and text ~ "API"]

在CDL空间中找到以下API相关文档:

📄 **VSDN Consumer Client Gateway – Vehicles V5**
   - API接口文档，包含完整的车辆服务API规范
   
📄 **1.3.1 Authorization** 
   - 包含多个API端点:
     - vehicle-user-auth API
     - authstatus API  
     - messagecenters approval API

📄 **Connectivity Vehicle Cloud**
   - 车联网云服务API集成说明
   - 包含FeatureValidation API调用

这些文档涵盖了Ford车联网系统的主要API接口和集成方式。
```

### 示例5: 创建新文档
```
👤 用户: 帮我在CDL空间创建一个名为"API集成最佳实践"的新文档

🤖 GitHub Copilot: 我来为你在Chinese Dev Lab空间创建这个新文档。

[通过MCP调用 create_page]

✅ **页面创建成功!**

📄 **新页面信息:**
- 标题: API集成最佳实践  
- 空间: Chinese Dev Lab (CDL)
- 页面ID: 607043200 (示例)
- 链接: https://ford.atlassian.net/wiki/spaces/CDL/pages/607043200

页面已创建，包含基础模板内容:
- 概述部分
- API设计原则
- 安全考虑
- 错误处理
- 示例代码

你可以在Confluence中进一步编辑和完善这个文档。
```

## 🚨 错误处理示例

### 示例6: 处理权限错误
```
👤 用户: 删除页面607043116

🤖 GitHub Copilot: 我尝试删除指定页面...

[通过MCP调用 delete_page]

❌ **操作失败**

错误信息: 没有权限删除此页面

📋 **建议解决方案:**
1. 联系页面所有者 Charles Liang (cliang20@ford.com)
2. 联系CDL空间管理员获取权限
3. 如果确需删除，可以先备份页面内容

⚠️ **安全提示:** 删除页面是不可逆操作，请谨慎处理重要技术文档。
```

## 💡 智能查询示例

### 示例7: 复合查询
```
👤 用户: 找出最近更新的授权相关文档，并告诉我主要变更

🤖 GitHub Copilot: 我来查找最近更新的授权文档并分析变更。

[通过MCP调用 search_pages with CQL: text ~ "Authorization" and lastModified >= "2025-01-01"]

📊 **最近更新的授权文档:**

📄 **1.3.1 Authorization** (最后更新: 2025-07-08)
   - 版本: 121 → 新增内容较多
   - 主要变更: 
     * 更新了VP/VCPS架构图
     * 添加了第二用户授权流程
     * 完善了错误代码说明表
   
📄 **Authorization Overview** (最后更新: 2025-06-15)
   - 更新了VSDN团队联系信息
   - 新增了MRC规则详细说明

🔍 **变更趋势分析:**
最近的更新主要集中在:
1. 架构优化 (VCS → VP/VCPS)
2. 多用户支持增强
3. 错误处理机制完善

这些变更反映了Ford车联网授权系统的持续演进和优化。
```

## 🎯 实用技巧

### 自然语言查询
```
👤 用户: 车联网授权失败了怎么办？

🤖 GitHub Copilot: 我来查找车联网授权故障处理的相关信息。

[分析查询意图，搜索故障排除文档]

根据Confluence文档，车联网授权失败的常见原因和解决方案:

❌ **常见失败原因:**
- 错误代码 311: 已有用户授权此设备
- 错误代码 314: 其他用户授权进行中  
- 错误代码 580: 超过最大并发授权限制
- 错误代码 581: 24小时内拒绝次数过多

🔧 **解决方案:**
1. **检查授权状态**: 使用authstatus API查询当前状态
2. **等待冷却期**: 如果触发拒绝限制，等待24小时恢复
3. **检查TCU连接**: 确保车机正常连接到云端
4. **重新激活**: 车机断电重启后重新尝试授权

📞 **联系支持**: 如问题持续，联系VSDN团队 (uk3@ford.com)
```

## 📚 学习建议

1. **从基础开始**: 先熟悉 `list spaces` 和 `search` 命令
2. **使用自然语言**: Copilot会自动转换为MCP调用
3. **结合分析**: 让Copilot分析获取的内容，而不只是展示原始数据
4. **善用上下文**: 在对话中引用之前的查询结果
5. **实践场景**: 结合实际工作场景进行查询和操作

---

💡 **提示**: 这些示例展示了Copilot如何智能地将自然语言查询转换为MCP协议调用，并提供有意义的分析和建议。在实际使用中，你可以用更自然的语言与Copilot交互，它会自动选择合适的MCP工具来满足你的需求。
