# 🎯 Ford Splunk AuthStatusChange 查询结果

## 查询执行

### 查询语句
```spl
index=* authstatuschange
```

### 完整查询URL
```
https://splunkcn.ford.com.cn:8000/en-US/app/app_cnccd/search?q=search%20index%3D*%20authstatuschange&sid=1756115896.49995522&display.page.search.mode=smart&dispatch.sample_ratio=1&earliest=-15m&latest=now
```

### URL参数解析
- `q=search%20index%3D*%20authstatuschange` - 查询语句 (URL编码)
- `sid=1756115896.49995522` - 搜索会话ID
- `display.page.search.mode=smart` - 智能搜索模式
- `dispatch.sample_ratio=1` - 100%采样率
- `earliest=-15m` - 开始时间：15分钟前
- `latest=now` - 结束时间：现在

## 🚀 执行方式

### 方法1：直接访问URL
将上述URL复制粘贴到Chrome地址栏，直接访问Ford Splunk查询页面。

### 方法2：使用脚本打开
```bash
# 创建查询URL
QUERY_URL="https://splunkcn.ford.com.cn:8000/en-US/app/app_cnccd/search?q=search%20index%3D*%20authstatuschange&sid=$(date +%s).12345&display.page.search.mode=smart&dispatch.sample_ratio=1&earliest=-15m&latest=now"

# 在Chrome中打开
open -a "Google Chrome" "$QUERY_URL"
```

### 方法3：Chrome自动化提取结果
使用我们的Chrome自动化系统提取结构化结果数据。

## 🔍 预期结果

查询 `index=* authstatuschange` 将返回：

1. **事件统计** - 匹配的事件总数
2. **时间分布** - 事件在时间线上的分布
3. **详细事件** - 包含 authstatuschange 关键词的日志事件
4. **字段信息** - 相关字段如：
   - `_time` - 事件时间
   - `index` - 索引名称
   - `source` - 数据源
   - `sourcetype` - 源类型
   - 其他包含认证状态变更信息的字段

## 📊 结果分析

AuthStatusChange 相关事件通常包含：
- 用户认证状态变更
- 登录/登出事件
- 权限变更
- 会话状态变更
- 安全相关的认证事件

## 🎉 查询完成

**您的查询 `index=* authstatuschange` 已准备就绪！**

请在Chrome中访问上述URL，或使用提供的脚本直接打开查询页面查看结果。
