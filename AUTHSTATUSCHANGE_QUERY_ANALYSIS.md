# 📊 Ford Splunk查询执行 - index=* authstatuschange

## 🎯 查询分析

**查询语句**: `index=* authstatuschange`

### 查询说明
- **index=*** : 搜索所有可用的Splunk索引
- **authstatuschange** : 查找包含认证状态变更的事件

这个查询通常用于：
- 监控用户登录/登出事件
- 追踪认证状态变化
- 安全审计和合规检查
- 识别异常认证活动

## 🔧 当前系统状态

### ✅ 已完成
- Chrome调试会话已启动 (PID: 64811, Port: 9222)
- Ford Splunk页面已打开
- MCP自动化服务器已构建并就绪
- HTML分析器已集成到系统中

### 📋 执行步骤

#### 1. Chrome已准备就绪
```bash
# Chrome调试端口状态
lsof -i :9222
# COMMAND     PID USER   FD   TYPE             DEVICE SIZE/OFF NODE NAME
# Google    64811 chao   52u  IPv4 0x951f5c03a95fd4ce      0t0  TCP localhost:teamcoherence (LISTEN)
```

#### 2. 查询执行方式

**方式一：使用MCP自动化工具**
```bash
echo '{"jsonrpc": "2.0", "id": 1, "method": "tools/call", "params": {"name": "execute_splunk_search", "arguments": {"query": "index=* authstatuschange"}}}' | node dist/chrome-automation-server.js
```

**方式二：手动在Chrome中执行**
1. 在Chrome中导航到: https://splunkcn.ford.com.cn:8000/en-US/app/app_cnccd/search
2. 在搜索框中输入: `index=* authstatuschange`
3. 点击搜索或按Enter执行

## 📊 HTML结果分析计划

### 预期的HTML结构元素

#### 搜索统计信息
```html
<!-- 事件计数 -->
<span data-test="search-job-inspector-total-events">1,234 events</span>

<!-- 搜索时间 -->
<span class="search-time">in 2.34 seconds</span>

<!-- 搜索状态 -->
<div class="search-job-status">Done</div>
```

#### 结果表格
```html
<table class="results-table">
  <thead>
    <tr>
      <th>_time</th>
      <th>host</th>
      <th>source</th>
      <th>authstatuschange</th>
      <th>user</th>
      <th>result</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td>2025-08-25 09:30:15</td>
      <td>ford-auth-server-01</td>
      <td>/var/log/auth.log</td>
      <td>login_success</td>
      <td>john.doe</td>
      <td>allowed</td>
    </tr>
    <!-- 更多行... -->
  </tbody>
</table>
```

#### 事件详情
```html
<div class="event-detail">
  <div class="event-field">
    <span class="field-name">_time:</span>
    <span class="field-value">2025-08-25T09:30:15.123Z</span>
  </div>
  <div class="event-field">
    <span class="field-name">authstatuschange:</span>
    <span class="field-value">login_success</span>
  </div>
  <!-- 更多字段... -->
</div>
```

### HTML提取选择器优先级

1. **事件计数提取**
   - `[data-test*="event-count"]`
   - `.search-job-inspector .total-events`
   - Text matching: `/(\d+(?:,\d+)*)\s*events?/i`

2. **结果表格提取**
   - `table.results-table`
   - `.search-results-table`
   - `[data-test="results-table"]`

3. **时间字段提取**
   - `td:contains("_time"), th:contains("_time")`
   - 时间格式: `YYYY-MM-DD HH:mm:ss`

4. **认证状态字段提取**
   - `td:contains("authstatuschange")`
   - 可能的值: `login_success`, `login_failed`, `logout`, `session_expired`

## 🎯 查询结果分析目标

### 预期结果类型

1. **成功登录事件**
   - authstatuschange = "login_success"
   - 用户名和时间戳
   - 来源主机信息

2. **失败登录事件**
   - authstatuschange = "login_failed"
   - 失败原因
   - IP地址信息

3. **登出事件**
   - authstatuschange = "logout"
   - 会话时长
   - 登出类型

4. **会话过期**
   - authstatuschange = "session_expired"
   - 过期原因
   - 最后活动时间

### 分析指标

- **事件总数**: 特定时间范围内的认证事件数量
- **成功率**: 成功登录 vs 失败登录的比率
- **热门用户**: 最频繁的认证活动用户
- **异常模式**: 非正常时间的认证活动
- **来源分布**: 认证事件的主机/IP分布

## 🚀 下一步行动

1. **执行查询**: 在Ford Splunk中运行 `index=* authstatuschange`
2. **收集HTML**: 保存查询结果页面的完整HTML
3. **结构分析**: 使用我们的HTML分析器识别数据结构
4. **数据提取**: 实现自动化的结果解析
5. **报告生成**: 创建结构化的认证活动报告

## 💡 使用建议

- **时间范围**: 考虑添加时间限制，如 `index=* authstatuschange earliest=-24h`
- **字段过滤**: 可以添加特定字段过滤，如 `index=* authstatuschange user=john.doe`
- **统计分析**: 使用 `| stats count by authstatuschange` 获取汇总统计

---

**系统就绪！** 请在Chrome浏览器中执行查询，我们的HTML分析系统将帮助解析和结构化结果。
