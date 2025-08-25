# Splunk SPL查询库

这是一个常用的Splunk搜索处理语言(SPL)查询集合，可以在Splunk MCP服务器中使用。

## 基础搜索

### 错误和异常搜索
```spl
# 搜索错误日志
error OR ERROR OR exception OR Exception

# 搜索Java异常堆栈
"Exception" OR "at java." OR "at org." OR "at com."

# 搜索HTTP错误状态码
status>=400

# 搜索特定错误类型
"NullPointerException" OR "OutOfMemoryError" OR "SQLException"
```

### 时间和主机过滤
```spl
# 搜索特定主机
host=server01

# 搜索多个主机
host IN (server01, server02, server03)

# 搜索最近1小时
earliest=-1h latest=now

# 搜索今天的日志
earliest=@d latest=now

# 搜索本周的日志
earliest=@w0 latest=@w6
```

## 统计和聚合

### 计数统计
```spl
# 按主机统计事件数
index=main | stats count by host

# 按状态码统计
index=main | stats count by status | sort -count

# 按小时统计事件
index=main | eval hour=strftime(_time, "%H") | stats count by hour | sort hour

# 错误率统计
index=main | stats count(eval(status>=400)) as errors, count as total | eval error_rate=round((errors/total)*100,2)
```

### Top和Rare分析
```spl
# Top 10 错误消息
index=main error | top 10 _raw

# 最少见的错误类型
index=main error | rare source

# Top用户活动
index=main | top user limit=20

# 最活跃的IP地址
index=main | top src_ip limit=10 showperc=true
```

## 时间序列分析

### 时间图表
```spl
# 每小时事件数趋势
index=main | timechart span=1h count

# 按状态码的时间趋势
index=main | timechart span=15m count by status

# 错误率时间趋势
index=main | timechart span=1h count(eval(status>=400)) as errors, count as total | eval error_rate=round((errors/total)*100,2)
```

### 性能监控
```spl
# 响应时间分析
index=main | stats avg(response_time), max(response_time), min(response_time), perc95(response_time) by host

# CPU使用率监控
index=main sourcetype=cpu | timechart span=5m avg(cpu_percent) by host

# 内存使用监控
index=main sourcetype=memory | eval memory_used_gb=memory_used/1024/1024/1024 | timechart span=5m avg(memory_used_gb) by host
```

## 日志解析和字段提取

### 正则表达式提取
```spl
# 提取IP地址
index=main | rex field=_raw "(?<ip_address>\d+\.\d+\.\d+\.\d+)"

# 提取用户代理
index=main | rex field=_raw "User-Agent:\s+(?<user_agent>[^\"]+)"

# 提取错误代码
index=main | rex field=_raw "ERROR\s+(?<error_code>\w+):\s+(?<error_msg>.*)"

# 提取JSON字段
index=main | rex field=_raw "\"level\":\s*\"(?<log_level>\w+)\""
```

### 字段操作
```spl
# 创建新字段
index=main | eval response_time_ms=response_time*1000

# 条件字段
index=main | eval severity=case(status<400,"normal",status<500,"warning",status>=500,"critical")

# 字符串操作
index=main | eval upper_source=upper(source), source_length=len(source)

# 数学计算
index=main | eval bandwidth_mbps=bytes/1024/1024, cost=bandwidth_mbps*0.1
```

## 安全和审计

### 安全事件检测
```spl
# 登录失败检测
index=security "login failed" OR "authentication failed" | stats count by user, src_ip | where count > 5

# 异常访问模式
index=main | stats dc(src_ip) as unique_ips by user | where unique_ips > 10

# 权限提升检测
index=security "sudo" OR "privilege" OR "elevation" | stats count by user, command

# 暴力攻击检测
index=main status=401 | bucket _time span=1m | stats count by _time, src_ip | where count > 20
```

### 网络监控
```spl
# 带宽使用Top 10
index=network | stats sum(bytes) as total_bytes by src_ip | sort -total_bytes | head 10

# 端口扫描检测
index=network | stats dc(dest_port) as port_count by src_ip | where port_count > 100

# DNS查询分析
index=dns | stats count by query | sort -count | head 20
```

## 应用性能监控

### Web应用监控
```spl
# 慢查询检测
index=app response_time > 5000 | stats count, avg(response_time) by endpoint

# 错误页面排行
index=web status>=400 | stats count by uri | sort -count | head 10

# 用户会话分析
index=app | stats count, avg(session_duration) by user | sort -count

# API调用统计
index=api | stats count, avg(response_time), perc95(response_time) by endpoint, method
```

### 数据库监控
```spl
# 数据库连接监控
index=db "connection" | timechart span=5m count by database

# 慢查询分析
index=db query_time > 1000 | stats count, avg(query_time) by query_type

# 死锁检测
index=db "deadlock" OR "lock timeout" | stats count by database, table
```

## 业务指标

### 电商分析
```spl
# 销售数据分析
index=sales | stats sum(amount) as total_sales, count as transaction_count by product

# 购物车放弃率
index=ecommerce | stats count(eval(action="add_to_cart")) as cart_adds, count(eval(action="purchase")) as purchases | eval abandonment_rate=round(((cart_adds-purchases)/cart_adds)*100,2)

# 用户转化漏斗
index=web | stats count(eval(page="home")) as home_visits, count(eval(page="product")) as product_views, count(eval(page="checkout")) as checkouts, count(eval(page="success")) as purchases
```

### 系统健康检查
```spl
# 服务可用性
index=health | eval availability=case(status="up",1,status="down",0) | stats avg(availability) as uptime_percentage by service

# 磁盘空间监控
index=system sourcetype=df | where usage_percent > 80 | stats values(mount_point) by host

# 内存泄漏检测
index=system sourcetype=memory | sort _time | streamstats avg(memory_used) as avg_memory by host | where memory_used > avg_memory*1.5
```

## 高级查询技巧

### 子搜索和联合
```spl
# 查找异常用户行为（子搜索）
index=main [search index=main error | stats count by user | where count > 100 | fields user]

# 关联不同索引的数据
index=app | join user [search index=user_profile | fields user, department]

# 联合多个搜索结果
(index=prod error) OR (index=staging error) | eval environment=case(index="prod","production",index="staging","staging")
```

### 预测和异常检测
```spl
# 趋势预测（简单）
index=main | timechart span=1h count | predict count

# 异常检测
index=main | timechart span=1h count | anomalousvalue count

# 基线比较
index=main | eval day_of_week=strftime(_time,"%A") | stats avg(count) as baseline by day_of_week | eval current_day=strftime(now(),"%A") | where day_of_week=current_day
```

## 使用建议

1. **索引优化**: 始终指定索引以提高搜索性能
2. **时间范围**: 使用适当的时间范围避免搜索过多数据
3. **字段提取**: 在搜索时提取字段而不是索引时
4. **统计优化**: 使用stats而不是transaction当可能时
5. **测试查询**: 在小时间范围内测试复杂查询

## 调试查询

```spl
# 查看搜索性能
| rest /services/search/jobs | search title="your_search_name" | eval duration=round(runDuration,2) | table sid, title, duration

# 显示字段信息
index=main | fieldsummary

# 检查数据质量
index=main | stats count, dc(_raw) as unique_events, earliest(_time) as first_event, latest(_time) as last_event
```
