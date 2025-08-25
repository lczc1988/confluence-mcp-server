# 🏢 Ford Splunk SSO 集成指南

## Ford SSO 认证配置

Ford使用Single Sign-On (SSO)系统访问Splunk。本指南将帮助您配置MCP服务器以连接Ford的Splunk实例。

## 📋 认证方式

Ford Splunk通常支持以下几种认证方式：

### 1. API Token 认证 (推荐)

这是最安全和推荐的方式，特别适用于自动化和API访问：

```bash
# .env 配置
SPLUNK_BASE_URL=https://ford-splunk-instance.ford.com:8089
SPLUNK_AUTH_METHOD=token
SPLUNK_API_TOKEN=your-ford-splunk-api-token
```

**如何获取API Token:**
1. 登录Ford Splunk Web界面
2. 进入 Settings → Tokens → New Token
3. 或通过IT服务台申请API访问token

### 2. 会话密钥认证

适用于临时访问：

```bash
# .env 配置  
SPLUNK_BASE_URL=https://ford-splunk-instance.ford.com:8089
SPLUNK_AUTH_METHOD=session
SPLUNK_SESSION_KEY=your-session-key
```

### 3. 基础认证 (备用方案)

使用Ford CDSID和密码：

```bash
# .env 配置
SPLUNK_BASE_URL=https://ford-splunk-instance.ford.com:8089
SPLUNK_AUTH_METHOD=basic
SPLUNK_USERNAME=your-cdsid
SPLUNK_PASSWORD=your-ford-password
```

## 🔧 配置步骤

### Step 1: 确定Ford Splunk服务器地址

Ford内部Splunk实例通常使用类似这样的地址：
- `https://splunk.ford.com:8089`
- `https://ford-splunk.dearborn.ford.com:8089`
- `https://internal-splunk.ford.com:8089`

**联系您的Ford IT团队获取确切地址。**

### Step 2: 配置环境变量

编辑您的 `.env` 文件：

```bash
# Ford Splunk 配置
SPLUNK_BASE_URL=https://your-ford-splunk-url:8089
SPLUNK_AUTH_METHOD=token  # 或 basic, session
SPLUNK_API_TOKEN=your-token  # 根据认证方式选择相应参数
SPLUNK_DEFAULT_INDEX=main
```

### Step 3: 网络和SSL配置

Ford内部系统可能使用自签名证书，您可能需要：

```bash
# 如果遇到SSL证书问题
SPLUNK_IGNORE_SSL=true
```

⚠️ **注意**: 仅在Ford内部网络中使用此选项。

## 🧪 测试连接

### 1. 构建项目
```bash
npm run build
```

### 2. 测试Ford SSO连接
```bash
# 使用专用的Ford Splunk服务器
node dist/ford-splunk-server.js
```

### 3. 运行连接测试
创建一个测试脚本来验证连接：

```bash
echo '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"test_sso_connection","arguments":{}}}' | node dist/ford-splunk-server.js
```

## 📝 Claude Desktop 配置

在您的Claude Desktop配置中使用Ford专用服务器：

```json
{
  "mcpServers": {
    "ford-splunk": {
      "command": "node",
      "args": ["/path/to/your/project/dist/ford-splunk-server.js"],
      "env": {
        "SPLUNK_BASE_URL": "https://ford-splunk-instance.ford.com:8089",
        "SPLUNK_AUTH_METHOD": "token",
        "SPLUNK_API_TOKEN": "your-ford-token",
        "SPLUNK_DEFAULT_INDEX": "main"
      }
    }
  }
}
```

## 🔍 常用Ford Splunk查询

### 车辆数据分析
```spl
index=vehicle_telemetry VIN=* | stats count by model, year
```

### 制造数据查询
```spl
index=manufacturing plant=* | stats count by plant, shift
```

### IT系统监控
```spl
index=windows host=ford-* EventCode=4625 | stats count by ComputerName
```

### 网络安全监控
```spl
index=security src_ip=* | stats count by action, src_ip | sort -count
```

## 🚨 故障排除

### 常见问题

1. **连接被拒绝**
   - 确认您在Ford VPN内
   - 验证Splunk服务器地址
   - 检查端口8089是否可访问

2. **认证失败**
   - 验证CDSID/密码是否正确
   - 确认API token是否有效
   - 检查账户是否有Splunk访问权限

3. **权限不足**
   - 联系Ford IT申请相应的Splunk角色
   - 确认对目标索引有读取权限
   - 检查搜索和警报创建权限

4. **SSL/TLS错误**
   - 尝试设置 `SPLUNK_IGNORE_SSL=true`
   - 或联系IT团队获取正确的证书配置

### 调试模式

启用详细日志记录：

```bash
DEBUG=1 node dist/ford-splunk-server.js
```

### 网络测试

测试基本网络连接：

```bash
# 测试端口连通性
nc -zv ford-splunk-instance.ford.com 8089

# 测试HTTPS连接
curl -k https://ford-splunk-instance.ford.com:8089/services/server/info
```

## 📞 获取帮助

如果遇到问题：

1. **Ford IT服务台**: 申请Splunk访问权限和API tokens
2. **Splunk管理员**: 获取索引访问权限和搜索权限
3. **网络团队**: 解决连接和防火墙问题

## 🔐 安全最佳实践

1. **使用API Token**: 避免在脚本中硬编码密码
2. **限制权限**: 只申请必要的搜索权限
3. **定期轮换**: 定期更新API tokens
4. **监控使用**: 定期检查API调用日志
5. **VPN要求**: 确保始终在Ford VPN内使用

## 📈 Ford特定索引

Ford Splunk可能包含以下索引：

- `windows` - Windows系统日志
- `linux` - Linux系统日志
- `network` - 网络设备日志
- `security` - 安全事件
- `manufacturing` - 制造系统数据
- `vehicle_telemetry` - 车辆遥测数据
- `application` - 应用程序日志

联系您的Splunk管理员获取完整的索引列表和权限。
