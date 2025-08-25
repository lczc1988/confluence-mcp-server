# 🎉 Ford Splunk MCP集成完成！

## 🏢 Ford SSO Splunk配置总结

您的MCP服务器现在已经完全支持Ford Splunk SSO集成。以下是为Ford环境特别优化的配置和使用指南。

## 📋 设置Ford Splunk凭据

### 步骤 1: 获取Ford Splunk访问权限

1. **联系Ford IT服务台**
   - 申请Splunk访问权限
   - 获取正确的Splunk服务器URL
   - 申请API Token（推荐）

2. **确认网络访问**
   - 确保您在Ford VPN内
   - 验证防火墙规则允许访问Splunk端口(8089)

### 步骤 2: 配置环境变量

编辑您的 `.env` 文件，根据Ford IT提供的信息填入：

```bash
# Ford Splunk SSO 配置
SPLUNK_BASE_URL=https://ford-splunk-instance.ford.com:8089  # 替换为实际Ford URL
SPLUNK_AUTH_METHOD=token  # 推荐使用token认证

# Token认证 (推荐)
SPLUNK_API_TOKEN=your-ford-splunk-api-token

# 或者基础认证
SPLUNK_USERNAME=your-cdsid
SPLUNK_PASSWORD=your-ford-password

# 可选配置
SPLUNK_DEFAULT_INDEX=main
SPLUNK_IGNORE_SSL=false  # 仅在遇到SSL问题时设为true
```

### 步骤 3: 测试连接

```bash
# 运行Ford专用测试
./ford-splunk-test.sh

# 如果测试通过，启动Ford Splunk服务器
npm run start:ford-splunk
```

## 🔧 Claude Desktop配置

使用以下配置将Ford Splunk集成到Claude Desktop：

```json
{
  "mcpServers": {
    "ford-splunk": {
      "command": "node",
      "args": ["/Users/chao/Documents/workspace/confluencemcplocal/dist/ford-splunk-server.js"],
      "env": {
        "SPLUNK_BASE_URL": "https://your-ford-splunk-url:8089",
        "SPLUNK_AUTH_METHOD": "token",
        "SPLUNK_API_TOKEN": "your-ford-token",
        "SPLUNK_DEFAULT_INDEX": "main"
      }
    }
  }
}
```

## 🎯 Ford特定的Splunk查询示例

### 车辆系统监控
```spl
index=vehicle_telemetry VIN=* | stats count by model, year, plant
```

### IT系统安全监控
```spl
index=windows host=ford-* EventCode=4625 | stats count by ComputerName, TargetUserName
```

### 制造系统分析
```spl
index=manufacturing plant=* | eval shift=case(hour>=6 AND hour<14,"Day",hour>=14 AND hour<22,"Afternoon",1=1,"Night") | stats count by plant, shift
```

### 网络安全事件
```spl
index=security action=blocked | stats count by src_ip, dest_ip | sort -count | head 20
```

## 🛠️ 可用工具

Ford Splunk MCP服务器提供以下工具：

1. **search_logs** - 使用SPL搜索Ford日志系统
2. **get_indexes** - 获取可访问的Ford Splunk索引
3. **create_alert** - 创建Ford系统监控警报
4. **get_alerts** - 管理现有的Ford Splunk警报
5. **test_sso_connection** - 测试Ford SSO连接状态

## 🚨 故障排除清单

### 网络问题
- [ ] 确认连接到Ford VPN
- [ ] 验证Splunk URL正确
- [ ] 测试端口8089连通性

### 认证问题
- [ ] 验证CDSID/密码或API Token
- [ ] 确认Splunk访问权限已批准
- [ ] 检查Token是否过期

### 权限问题
- [ ] 确认有目标索引的读取权限
- [ ] 验证搜索权限
- [ ] 检查警报创建权限

## 📞 Ford支持联系方式

1. **Ford IT服务台**: 申请Splunk访问和权限
2. **Splunk管理员**: 索引访问和搜索权限
3. **网络安全团队**: 网络访问和防火墙配置

## 🔐 安全最佳实践

1. **使用API Token**: 避免在配置中使用密码
2. **定期轮换凭据**: 按Ford安全政策更新Token
3. **限制权限**: 只申请必要的访问权限
4. **监控使用**: 定期检查API调用日志
5. **VPN要求**: 始终在Ford网络内使用

## 📈 下一步

一旦您获得Ford Splunk访问权限：

1. 更新 `.env` 文件中的实际凭据
2. 运行 `./ford-splunk-test.sh` 验证连接
3. 配置Claude Desktop使用Ford Splunk
4. 开始使用Ford特定的日志分析功能

## 🎊 恭喜！

您现在拥有一个完整的、为Ford环境优化的MCP服务器，支持：

✅ **Confluence文档管理**  
✅ **通用Splunk集成**  
✅ **Ford SSO Splunk专用集成**  
✅ **组合服务器模式**  
✅ **完整的测试工具套件**  
✅ **详细的文档和示例**  

这个强大的工具将大大提升您在Ford环境中的工作效率！🚀
