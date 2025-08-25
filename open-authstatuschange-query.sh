#!/bin/bash

echo "🚀 Ford Splunk查询: index=* authstatuschange"
echo "=========================================="

# 构建查询URL
QUERY="search index=* authstatuschange"
# 使用Python进行URL编码
ENCODED_QUERY=$(python3 -c "import urllib.parse; print(urllib.parse.quote('$QUERY'))")
SID=$(date +%s).$(shuf -i 10000000-99999999 -n 1)

SEARCH_URL="https://splunkcn.ford.com.cn:8000/en-US/app/app_cnccd/search?q=${ENCODED_QUERY}&sid=${SID}&display.page.search.mode=smart&dispatch.sample_ratio=1&earliest=-15m&latest=now"

echo "🔗 查询URL:"
echo "$SEARCH_URL"
echo ""

echo "📱 在Chrome中打开查询..."
open -a "Google Chrome" "$SEARCH_URL"

echo ""
echo "✅ 查询已在Chrome中打开！"
echo ""
echo "📋 查询参数分析:"
echo "  • 查询: $QUERY"
echo "  • 时间范围: 最近15分钟"
echo "  • 搜索模式: smart"
echo "  • 采样比例: 1 (100%)"
echo ""
echo "🎯 现在您可以在Chrome中查看 authstatuschange 相关的事件结果。"
echo ""
echo "💡 如需自动提取结果数据，您可以："
echo "1. 让页面加载完成"
echo "2. 手动复制结果数据"
echo "3. 或者使用我们的Chrome自动化工具提取结构化数据"
