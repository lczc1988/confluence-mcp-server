b#!/bin/bash

# Ford Splunk权限诊断脚本
echo "🔍 Ford Splunk权限诊断工具"
echo "=========================="

# 读取配置
if [ -f .env ]; then
    export $(grep -v '^#' .env | xargs)
fi

echo ""
echo "📋 当前配置检查:"
echo "服务器: ${SPLUNK_BASE_URL:-未配置}"
echo "用户名: ${SPLUNK_USERNAME:-未配置}"
echo "认证方式: ${SPLUNK_AUTH_METHOD:-未配置}"
echo ""

# 网络连通性测试
echo "🌐 网络连通性测试:"
if ping -c 1 splunkcn.ford.com.cn >/dev/null 2>&1; then
    echo "✅ 能够ping通Splunk服务器"
else
    echo "❌ 无法ping通Splunk服务器 - 请检查VPN连接"
fi

# 端口测试
echo ""
echo "🔌 端口连接测试:"
nc -z -v -w5 splunkcn.ford.com.cn 8000 2>&1 | grep -q "succeeded" && echo "✅ 端口8000可访问" || echo "❌ 端口8000不可访问"

# SSL证书测试
echo ""
echo "🔒 SSL证书测试:"
echo | openssl s_client -connect splunkcn.ford.com.cn:8000 -servername splunkcn.ford.com.cn 2>/dev/null | grep -q "CONNECTED" && echo "✅ SSL连接正常" || echo "❌ SSL连接有问题"

echo ""
echo "💡 如果上述测试失败，可能的原因:"
echo "1. 未连接Ford VPN"
echo "2. Ford防火墙阻止了连接"
echo "3. Splunk服务器地址不正确"
echo "4. 您的账户没有Splunk访问权限"

echo ""
echo "🚀 建议的解决步骤:"
echo "1. 确保连接Ford VPN"
echo "2. 联系Ford IT确认Splunk访问权限"
echo "3. 确认正确的Splunk服务器地址"
