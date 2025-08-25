# 🔍 Splunk页面提取器使用指南

## 概述

Splunk页面提取器是一个专门设计的MCP服务器，用于从Splunk Web界面提取数据，无需API Token认证。它可以分析您已打开的Splunk页面HTML内容，提取有用信息。

## 🚀 快速开始

### 1. 启动页面提取器服务器

```bash
npm run start:page-extractor
```

### 2. 配置Claude Desktop

将以下配置添加到您的Claude Desktop配置文件中：

```json
{
  "mcpServers": {
    "splunk-page-extractor": {
      "command": "node",
      "args": ["/Users/chao/Documents/workspace/confluencemcplocal/dist/splunk-page-extractor.js"],
      "env": {}
    }
  }
}
```

## 📊 支持的功能

### 1. 提取搜索结果 (`extract_search_results`)
从Splunk搜索结果页面提取表格数据

**使用方法：**
1. 在Ford Splunk中进行搜索
2. 复制整个页面HTML（Ctrl+A, Ctrl+C）
3. 在Claude中使用工具提取结果

### 2. 提取搜索统计信息 (`extract_search_stats`)
获取搜索执行统计信息，如事件数量、搜索时间等

### 3. 提取索引信息 (`extract_index_info`)
从索引页面或下拉菜单中获取可用索引列表

### 4. 提取应用程序列表 (`extract_apps`)
获取Splunk中安装的应用程序信息

### 5. 提取用户权限 (`extract_user_permissions`)
获取当前用户的角色和权限信息

### 6. 提取已保存的搜索 (`extract_saved_searches`)
获取用户保存的搜索列表

### 7. 智能页面分析 (`analyze_splunk_page`)
自动识别页面类型并提取所有相关信息

## 🛠️ 实际使用步骤

### 方法1: 手动复制HTML
1. 打开Ford Splunk页面
2. 按 `Ctrl+A` 选择全部内容
3. 按 `Ctrl+C` 复制HTML
4. 在Claude中粘贴并请求分析

### 方法2: 使用浏览器开发者工具
1. 按 `F12` 打开开发者工具
2. 找到 `<html>` 标签
3. 右键选择 "Copy outerHTML"
4. 在Claude中使用提取工具

### 方法3: 使用浏览器扩展
安装页面内容提取扩展程序来自动获取HTML

## 💡 实际使用示例

### 示例1: 分析搜索结果页面
```
请帮我分析这个Splunk搜索结果页面的数据：

[粘贴Splunk搜索结果页面的HTML内容]

使用 analyze_splunk_page 工具自动分析
```

### 示例2: 获取可用索引
```
帮我从这个Splunk页面提取所有可用的索引：

[粘贴包含索引信息的页面HTML]

使用 extract_index_info 工具
```

### 示例3: 检查用户权限
```
请分析我的Splunk用户权限：

[粘贴用户设置页面HTML]

使用 extract_user_permissions 工具
```

## 🎯 Ford环境特定提示

### 1. 常见Ford Splunk页面
- 搜索页面: `https://splunkcn.ford.com.cn:8000/en-US/app/search/search`
- 索引页面: `https://splunkcn.ford.com.cn:8000/en-US/manager/system/data/indexes`
- 应用页面: `https://splunkcn.ford.com.cn:8000/en-US/manager/system/apps/local`

### 2. 提取技巧
- 确保页面完全加载后再复制HTML
- 包含完整的页面内容，不要只复制部分
- 如果数据表格很大，可能需要滚动加载所有内容

### 3. 故障排除
- 如果提取结果为空，检查HTML是否包含预期的CSS选择器
- Ford Splunk可能使用自定义CSS类名，工具会自动适配

## 📁 支持的页面类型

| 页面类型 | 描述 | 提取内容 |
|---------|-----|---------|
| 搜索结果 | 包含搜索查询结果的页面 | 表格数据、统计信息 |
| 应用管理 | Splunk应用程序列表页面 | 应用名称、描述、URL |
| 索引管理 | 数据索引配置页面 | 索引名称列表 |
| 用户设置 | 用户权限和角色页面 | 角色、权限列表 |
| 已保存搜索 | 用户保存的搜索列表 | 搜索名称、描述 |
| 仪表板 | Splunk仪表板页面 | 自动检测内容类型 |

## 🔧 高级功能

### 自动页面类型识别
工具可以自动识别页面类型并提取相应信息：

```javascript
// 使用analyze_splunk_page工具
{
  "htmlContent": "完整的页面HTML",
  "pageType": "auto"  // 自动识别
}
```

### 指定页面类型
如果自动识别不准确，可以手动指定：

```javascript
{
  "htmlContent": "页面HTML",
  "pageType": "search"  // 明确指定为搜索页面
}
```

## 🚨 注意事项

1. **隐私保护**: 只提取结构化数据，不存储敏感信息
2. **网络安全**: 工具在本地运行，不会向外部发送数据
3. **性能优化**: 大型页面可能需要几秒钟处理时间
4. **兼容性**: 支持现代版本的Splunk Web界面

## 📞 支持

如果遇到问题：
1. 检查页面HTML是否完整
2. 确认页面已完全加载
3. 尝试不同的提取工具
4. 查看控制台错误信息

这个解决方案完美解决了Ford Splunk Token获取困难的问题，让您能够直接从浏览器页面提取所需数据！
