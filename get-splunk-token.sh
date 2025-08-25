#!/bin/bash

# Ford Splunk API Token 获取脚本
# 使用此脚本通过用户名密码获取API Token

# 配置您的Ford Splunk信息
SPLUNK_HOST="your-ford-splunk-url.ford.com"
SPLUNK_PORT="8089"
FORD_CDSID="your-cdsid"

echo "🔐 Ford Splunk API Token 获取工具"
echo "================================"
echo ""

# 提示输入密码
echo -n "请输入您的Ford密码: "
read -s FORD_PASSWORD
echo ""

# 获取Session Key (可用作临时token)
echo "📡 正在连接Ford Splunk服务器..."

RESPONSE=$(curl -k -s -X POST \
    "https://${SPLUNK_HOST}:${SPLUNK_PORT}/services/auth/login" \
    -d "username=${FORD_CDSID}&password=${FORD_PASSWORD}" \
    --connect-timeout 10)

if [ $? -eq 0 ]; then
    SESSION_KEY=$(echo "$RESPONSE" | grep -oP '(?<=<sessionKey>)[^<]+')
    
    if [ ! -z "$SESSION_KEY" ]; then
        echo "✅ 成功获取Session Key!"
        echo ""
        echo "🔑 将以下配置添加到您的 .env 文件："
        echo "SPLUNK_BASE_URL=https://${SPLUNK_HOST}:${SPLUNK_PORT}"
        echo "SPLUNK_AUTH_METHOD=session"
        echo "SPLUNK_SESSION_KEY=${SESSION_KEY}"
        echo ""
        echo "⚠️  注意: Session Key有时效性，通常24小时后过期"
        
        # 测试连接
        echo ""
        echo "🧪 测试连接..."
        TEST_RESPONSE=$(curl -k -s \
            "https://${SPLUNK_HOST}:${SPLUNK_PORT}/services/server/info" \
            -H "Authorization: Splunk ${SESSION_KEY}")
        
        if echo "$TEST_RESPONSE" | grep -q "version"; then
            echo "✅ 连接测试成功!"
        else
            echo "❌ 连接测试失败"
        fi
    else
        echo "❌ 无法获取Session Key"
        echo "可能的原因:"
        echo "- 用户名或密码错误"
        echo "- 服务器地址不正确"  
        echo "- 网络连接问题"
        echo "- 需要VPN连接"
    fi
else
    echo "❌ 无法连接到Splunk服务器"
    echo "请检查:"
    echo "- 是否连接Ford VPN"
    echo "- 服务器地址是否正确"
    echo "- 网络防火墙设置"
fi

echo ""
echo "💡 其他获取Token的方式:"
echo "1. 登录Splunk Web界面 → Settings → Tokens"
echo "2. 联系Ford IT服务台申请API访问"
echo "3. 咨询Splunk管理员"
