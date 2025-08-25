#!/usr/bin/env node

import puppeteer from 'puppeteer';
import fs from 'fs';

async function extractAuthStatusChangeLogs() {
  console.log('🔍 提取Ford Splunk AuthStatusChange日志数据');
  console.log('=============================================');

  try {
    // 启动Chrome或连接现有实例
    let browser;
    try {
      browser = await puppeteer.connect({
        browserURL: 'http://127.0.0.1:9222'
      });
      console.log('✅ 连接到现有Chrome实例');
    } catch (e) {
      console.log('🚀 启动新的Chrome实例...');
      browser = await puppeteer.launch({
        headless: false,
        args: ['--remote-debugging-port=9222']
      });
    }

    const page = await browser.newPage();

    // 构建查询URL
    const query = 'search index=* authstatuschange';
    const encodedQuery = encodeURIComponent(query);
    const sid = Date.now() + '.' + Math.floor(Math.random() * 100000000);
    
    // 扩大时间范围以获取更多数据
    const searchUrl = `https://splunkcn.ford.com.cn:8000/en-US/app/app_cnccd/search?q=${encodedQuery}&sid=${sid}&display.page.search.mode=smart&dispatch.sample_ratio=1&earliest=-24h&latest=now`;

    console.log('🔗 查询URL:');
    console.log(searchUrl);
    console.log('');

    // 导航到查询页面
    console.log('📍 导航到Ford Splunk查询页面...');
    await page.goto(searchUrl, {
      waitUntil: 'networkidle0',
      timeout: 60000
    });

    console.log(`📄 当前页面: ${page.url()}`);
    console.log(`📄 页面标题: ${await page.title()}`);
    console.log('');

    // 等待搜索结果加载
    console.log('⏳ 等待搜索结果加载...');
    await new Promise(resolve => setTimeout(resolve, 20000)); // 等待20秒

    // 提取日志数据
    console.log('📊 提取日志数据...');
    
    const logData = await page.evaluate(() => {
      const results = {
        metadata: {
          query: 'index=* authstatuschange',
          extractTime: new Date().toISOString(),
          totalEvents: 0,
          searchTime: null
        },
        logs: []
      };

      // 提取搜索统计
      const bodyText = document.body.textContent || '';
      const eventMatch = bodyText.match(/(\d+(?:,\d+)*)\s*events?/i);
      const timeMatch = bodyText.match(/in\s*([\d.]+)\s*seconds?/i);
      
      if (eventMatch) {
        results.metadata.totalEvents = eventMatch[1].replace(/,/g, '');
      }
      if (timeMatch) {
        results.metadata.searchTime = timeMatch[1] + ' seconds';
      }

      // 方法1: 提取表格数据
      const tables = document.querySelectorAll('table');
      for (const table of tables) {
        const headers = Array.from(table.querySelectorAll('th')).map(th => th.textContent?.trim() || '');
        const rows = Array.from(table.querySelectorAll('tbody tr, tr'));
        
        if (headers.length > 0 && rows.length > 1) {
          for (let i = 1; i < Math.min(rows.length, 101); i++) { // 最多100条记录
            const row = rows[i];
            const cells = Array.from(row.querySelectorAll('td')).map(td => td.textContent?.trim() || '');
            
            if (cells.length > 0) {
              const logEntry = {};
              headers.forEach((header, index) => {
                if (cells[index]) {
                  logEntry[header] = cells[index];
                }
              });
              
              // 确保有实际内容
              if (Object.keys(logEntry).length > 0) {
                logEntry._extractIndex = results.logs.length + 1;
                results.logs.push(logEntry);
              }
            }
          }
        }
      }

      // 方法2: 如果没有表格，尝试提取事件列表
      if (results.logs.length === 0) {
        const eventElements = document.querySelectorAll('[class*="event"], [class*="result"], .splEvent, .event-row');
        
        for (let i = 0; i < Math.min(eventElements.length, 100); i++) {
          const element = eventElements[i];
          const eventText = element.textContent?.trim();
          
          if (eventText && eventText.length > 10) {
            // 尝试解析事件文本
            const logEntry = {
              _extractIndex: i + 1,
              _rawEvent: eventText,
              _elementClass: element.className
            };
            
            // 尝试提取时间戳
            const timeMatch = eventText.match(/(\d{4}-\d{2}-\d{2}\s+\d{2}:\d{2}:\d{2})/);
            if (timeMatch) {
              logEntry._time = timeMatch[1];
            }
            
            // 查找authstatuschange相关内容
            if (eventText.toLowerCase().includes('authstatuschange')) {
              logEntry._containsKeyword = true;
            }
            
            results.logs.push(logEntry);
          }
        }
      }

      // 方法3: 提取页面中所有包含authstatuschange的文本
      if (results.logs.length === 0) {
        const walker = document.createTreeWalker(
          document.body,
          NodeFilter.SHOW_TEXT,
          null,
          false
        );
        
        const textNodes = [];
        let node;
        while (node = walker.nextNode()) {
          if (node.textContent.toLowerCase().includes('authstatuschange')) {
            textNodes.push(node.textContent.trim());
          }
        }
        
        // 将文本节点转换为日志条目
        textNodes.slice(0, 50).forEach((text, index) => {
          if (text.length > 20) {
            results.logs.push({
              _extractIndex: index + 1,
              _rawText: text,
              _method: 'textnode_extraction'
            });
          }
        });
      }

      return results;
    });

    console.log('📈 提取结果统计:');
    console.log(`   总事件数: ${logData.metadata.totalEvents}`);
    console.log(`   搜索时间: ${logData.metadata.searchTime || 'Unknown'}`);
    console.log(`   提取日志数: ${logData.logs.length}`);
    console.log('');

    if (logData.logs.length > 0) {
      console.log('📋 日志数据预览 (前3条):');
      logData.logs.slice(0, 3).forEach((log, index) => {
        console.log(`\n--- 日志 ${index + 1} ---`);
        Object.entries(log).forEach(([key, value]) => {
          if (typeof value === 'string' && value.length > 100) {
            console.log(`${key}: ${value.substring(0, 100)}...`);
          } else {
            console.log(`${key}: ${value}`);
          }
        });
      });
    }

    // 保存结构化日志数据
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const jsonFile = `/tmp/authstatuschange-logs-${timestamp}.json`;
    const txtFile = `/tmp/authstatuschange-logs-${timestamp}.txt`;
    
    // 保存JSON格式
    fs.writeFileSync(jsonFile, JSON.stringify(logData, null, 2));
    console.log(`\n💾 JSON格式日志已保存: ${jsonFile}`);
    
    // 保存纯文本格式 (便于Copilot分析)
    let textOutput = `Ford Splunk AuthStatusChange 日志分析
========================================

查询: ${logData.metadata.query}
提取时间: ${logData.metadata.extractTime}
总事件数: ${logData.metadata.totalEvents}
搜索时间: ${logData.metadata.searchTime}
提取条数: ${logData.logs.length}

详细日志记录:
============

`;

    logData.logs.forEach((log, index) => {
      textOutput += `\n--- 日志记录 ${index + 1} ---\n`;
      Object.entries(log).forEach(([key, value]) => {
        textOutput += `${key}: ${value}\n`;
      });
    });

    fs.writeFileSync(txtFile, textOutput);
    console.log(`💾 文本格式日志已保存: ${txtFile}`);

    // 生成Copilot分析提示
    const copilotPrompt = `# Ford Splunk AuthStatusChange 日志分析

## 数据概览
- 查询: ${logData.metadata.query}
- 总事件数: ${logData.metadata.totalEvents}
- 提取的日志条数: ${logData.logs.length}
- 提取时间: ${logData.metadata.extractTime}

## 日志数据
\`\`\`json
${JSON.stringify(logData.logs.slice(0, 10), null, 2)}
\`\`\`

请帮我分析这些AuthStatusChange相关的日志数据:
1. 识别主要的认证状态变更模式
2. 分析时间分布和频率
3. 提取关键字段和异常情况
4. 总结安全相关的发现
`;

    const copilotFile = `/tmp/authstatuschange-copilot-analysis-${timestamp}.md`;
    fs.writeFileSync(copilotFile, copilotPrompt);
    console.log(`🤖 Copilot分析文件已保存: ${copilotFile}`);

    // 截图保存
    console.log('\n📸 保存页面截图...');
    await page.screenshot({ path: `/tmp/authstatuschange-extraction-${timestamp}.png`, fullPage: false });
    console.log(`💾 截图已保存: /tmp/authstatuschange-extraction-${timestamp}.png`);

    console.log('\n🎉 日志提取完成!');
    console.log('\n📋 生成的文件:');
    console.log(`  • JSON数据: ${jsonFile}`);
    console.log(`  • 文本数据: ${txtFile}`);
    console.log(`  • Copilot分析: ${copilotFile}`);
    console.log('\n💡 使用建议:');
    console.log('  1. 将Copilot分析文件内容复制到Claude/ChatGPT进行深度分析');
    console.log('  2. 使用JSON数据进行程序化处理');
    console.log('  3. 使用文本数据进行人工审查');

    await browser.close();

    // 返回提取的数据供进一步处理
    return {
      jsonFile,
      txtFile,
      copilotFile,
      extractedLogs: logData.logs.length,
      totalEvents: logData.metadata.totalEvents
    };

  } catch (error) {
    console.error('❌ 日志提取失败:', error.message);
    console.error('完整错误:', error);
    return null;
  }
}

// 执行日志提取
extractAuthStatusChangeLogs().then(result => {
  if (result) {
    console.log('\n✅ 日志提取任务完成');
    console.log(`📊 提取了 ${result.extractedLogs} 条日志记录`);
    console.log(`🔗 总事件数: ${result.totalEvents}`);
  }
});
