# Splunk MCP Server Integration Guide

这个项目现在包含了Splunk日志系统的MCP服务器集成，可以与现有的Confluence MCP服务器一起使用。

## 功能特性

### Splunk MCP服务器功能
- **日志搜索**: 使用SPL (Splunk Processing Language) 搜索日志
- **索引管理**: 列出可用的Splunk索引
- **警报管理**: 创建和管理Splunk警报/保存搜索
- **时间范围查询**: 支持灵活的时间范围搜索

### 组合服务器
- 同时提供Confluence和Splunk功能
- 根据配置自动启用可用的服务
- 统一的MCP接口

## 配置设置

### 环境变量

在您的`.env`文件中添加以下Splunk配置：

```bash
# Splunk配置
SPLUNK_BASE_URL=https://your-splunk-instance.com:8089
SPLUNK_USERNAME=your-splunk-username
SPLUNK_PASSWORD=your-splunk-password
SPLUNK_DEFAULT_INDEX=main  # 可选，默认索引
```

### 配置选项

1. **仅Confluence**: 只配置Confluence环境变量
2. **仅Splunk**: 只配置Splunk环境变量  
3. **组合模式**: 同时配置两种服务的环境变量

## 可用的服务器

### 1. Confluence MCP服务器 (原有)
```bash
npm run start:confluence
# 或
node dist/index.js
```

### 2. Splunk MCP服务器 (新增)
```bash
npm run start:splunk
# 或
node dist/splunk-server.js
```

### 3. 组合MCP服务器 (推荐)
```bash
npm run start:combined
# 或
node dist/combined-server.js
```

## 可用工具

### Splunk工具

#### 1. search_splunk_logs
搜索Splunk日志

**参数:**
- `query` (必需): SPL查询语句
- `earliest_time` (可选): 最早时间 (例: '-1h', '-1d')
- `latest_time` (可选): 最晚时间 (例: 'now')
- `max_results` (可选): 最大结果数 (默认: 100)
- `index` (可选): 指定索引

**示例查询:**
```spl
error OR exception | head 10
index=main sourcetype=access_combined | head 20
host=server01 AND level=ERROR | stats count by source
```

#### 2. get_splunk_indexes
获取可用的Splunk索引列表

#### 3. create_splunk_alert
创建Splunk警报

**参数:**
- `name` (必需): 警报名称
- `search` (必需): SPL查询
- `cron_schedule` (必需): Cron调度表达式
- `description` (可选): 描述
- `email_to` (可选): 邮件地址

#### 4. get_splunk_alerts
获取现有的Splunk警报列表

## 使用示例

### 1. 构建项目
```bash
npm run build
```

### 2. 测试连接
```bash
# 使用交互式测试脚本
./splunk-interactive-test.sh
```

### 3. 在Claude Desktop中配置

在Claude Desktop的配置文件中添加：

```json
{
  "mcpServers": {
    "confluence-splunk": {
      "command": "node",
      "args": ["/path/to/your/project/dist/combined-server.js"],
      "env": {
        "CONFLUENCE_BASE_URL": "https://your-domain.atlassian.net",
        "CONFLUENCE_USERNAME": "your-email@example.com",
        "CONFLUENCE_API_TOKEN": "your-confluence-token",
        "SPLUNK_BASE_URL": "https://your-splunk-instance.com:8089",
        "SPLUNK_USERNAME": "your-splunk-username",
        "SPLUNK_PASSWORD": "your-splunk-password",
        "SPLUNK_DEFAULT_INDEX": "main"
      }
    }
  }
}
```

## SPL查询示例

### 基础查询
```spl
# 搜索错误日志
error OR ERROR OR exception

# 搜索特定主机的日志
host=server01

# 搜索特定时间范围
index=main earliest=-24h latest=now

# 统计计数
index=main error | stats count by host

# 时间图表
index=main | timechart span=1h count

# 字段提取和过滤
index=main sourcetype=access_combined status=500
```

### 高级查询
```spl
# 错误趋势分析
index=main (error OR exception OR fail) 
| eval hour=strftime(_time, "%H") 
| stats count by hour 
| sort hour

# Top错误消息
index=main error 
| rex field=_raw "ERROR:\s+(?<error_msg>.*)" 
| stats count by error_msg 
| sort -count 
| head 10

# 主机性能监控
index=main sourcetype=cpu_usage 
| stats avg(cpu_percent) as avg_cpu by host 
| where avg_cpu > 80
```

## 故障排除

### 常见问题

1. **连接失败**: 检查Splunk URL和端口是否正确
2. **认证错误**: 验证用户名和密码
3. **搜索超时**: 调整查询或缩小时间范围
4. **权限不足**: 确保用户有搜索相关索引的权限

### 调试模式
```bash
# 启用详细日志
DEBUG=1 node dist/splunk-server.js
```

### 测试连接
```bash
# 快速测试Splunk连接
curl -k -u username:password "https://your-splunk:8089/services/auth/login" -d username=username -d password=password
```

## 安全注意事项

1. **凭证管理**: 使用环境变量存储敏感信息
2. **HTTPS**: 确保使用HTTPS连接Splunk
3. **权限控制**: 为MCP服务器创建专用的Splunk用户，限制必要权限
4. **网络访问**: 确保网络连接安全

## 扩展功能

这个Splunk MCP服务器支持进一步扩展：

1. **实时搜索**: 添加实时搜索功能
2. **仪表板**: 创建和管理Splunk仪表板
3. **数据输入**: 配置数据输入源
4. **用户管理**: 管理Splunk用户和角色
5. **报告生成**: 自动生成和分发报告

## 更多资源

- [Splunk REST API文档](https://docs.splunk.com/Documentation/Splunk/latest/RESTREF/RESTprolog)
- [SPL搜索语言参考](https://docs.splunk.com/Documentation/Splunk/latest/SearchReference/WhatsInThisManual)
- [MCP协议规范](https://modelcontextprotocol.io/)
