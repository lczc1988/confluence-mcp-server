#!/usr/bin/env node

import puppeteer from 'puppeteer';

async function executeQueryViaURL() {
  console.log('🚀 通过URL直接执行Ford Splunk查询');
  console.log('====================================');

  try {
    // 连接到现有的Chrome实例
    const browser = await puppeteer.connect({
      browserURL: 'http://127.0.0.1:9222'
    });

    console.log('✅ 已连接到Chrome实例');

    const pages = await browser.pages();
    const page = pages[0] || await browser.newPage();

    // 构建查询URL
    const baseUrl = 'https://splunkcn.ford.com.cn:8000/en-US/app/app_cnccd/search';
    const query = 'search index=* authstatuschange';
    const encodedQuery = encodeURIComponent(query);
    
    // 生成新的搜索ID（类似示例中的sid）
    const sid = Date.now() + '.' + Math.floor(Math.random() * 100000000);
    
    const searchUrl = `${baseUrl}?q=${encodedQuery}&sid=${sid}&display.page.search.mode=smart&dispatch.sample_ratio=1&earliest=-15m&latest=now`;

    console.log('🔗 查询URL:');
    console.log(searchUrl);
    console.log('');

    // 直接导航到查询URL
    console.log('📍 导航到查询URL...');
    await page.goto(searchUrl, {
      waitUntil: 'networkidle0',
      timeout: 60000
    });

    console.log(`📄 当前页面: ${page.url()}`);
    console.log(`📄 页面标题: ${await page.title()}`);
    console.log('');

    // 等待搜索结果加载
    console.log('⏳ 等待搜索结果加载...');
    
    // 等待更长时间以确保结果完全加载
    await new Promise(resolve => setTimeout(resolve, 15000));

    // 分析搜索统计
    console.log('📊 提取搜索统计信息...');
    
    const searchStats = await page.evaluate(() => {
      const bodyText = document.body.textContent || '';
      
      // 多种事件计数模式
      const eventPatterns = [
        /(\d+(?:,\d+)*)\s*events?/i,
        /(\d+(?:,\d+)*)\s*结果/i,
        /Found\s*(\d+(?:,\d+)*)/i,
        /Total\s*:\s*(\d+(?:,\d+)*)/i
      ];
      
      let eventCount = 'Unknown';
      for (const pattern of eventPatterns) {
        const match = bodyText.match(pattern);
        if (match) {
          eventCount = match[1];
          break;
        }
      }
      
      // 搜索时间模式
      const timePatterns = [
        /in\s*([\d.]+)\s*seconds?/i,
        /耗时\s*([\d.]+)\s*秒/i,
        /([\d.]+)s/i
      ];
      
      let searchTime = 'Unknown';
      for (const pattern of timePatterns) {
        const match = bodyText.match(pattern);
        if (match) {
          searchTime = match[1];
          break;
        }
      }
      
      return {
        eventCount,
        searchTime,
        hasResults: bodyText.includes('events') || bodyText.includes('结果') || document.querySelector('table') !== null,
        bodySnippet: bodyText.substring(0, 500) + '...'
      };
    });

    console.log('📈 搜索统计:');
    console.log(`   事件数量: ${searchStats.eventCount}`);
    console.log(`   搜索时间: ${searchStats.searchTime} 秒`);
    console.log(`   有结果: ${searchStats.hasResults}`);
    console.log('');

    // 提取表格数据
    console.log('📋 提取查询结果...');
    
    const results = await page.evaluate(() => {
      const tables = document.querySelectorAll('table');
      const allResults = [];
      
      // 尝试不同的结果提取方式
      for (let i = 0; i < tables.length; i++) {
        const table = tables[i];
        
        // 获取表头
        const headers = [];
        const headerCells = table.querySelectorAll('th');
        headerCells.forEach(th => {
          const text = th.textContent?.trim();
          if (text) headers.push(text);
        });
        
        // 获取数据行
        const rows = [];
        const dataRows = table.querySelectorAll('tbody tr, tr');
        
        for (let j = 0; j < Math.min(dataRows.length, 10); j++) {
          const row = dataRows[j];
          const cells = row.querySelectorAll('td');
          
          if (cells.length > 0) {
            const rowData = [];
            cells.forEach(td => {
              rowData.push(td.textContent?.trim() || '');
            });
            rows.push(rowData);
          }
        }
        
        if (headers.length > 0 || rows.length > 0) {
          allResults.push({
            tableIndex: i,
            headers,
            rows: rows.slice(0, 5), // 只取前5行
            totalRows: rows.length
          });
        }
      }
      
      // 如果没有找到表格，尝试其他结构
      if (allResults.length === 0) {
        const eventElements = document.querySelectorAll('[class*="event"], [class*="result"], .splEvent');
        const events = [];
        
        for (let i = 0; i < Math.min(eventElements.length, 5); i++) {
          const element = eventElements[i];
          events.push({
            text: element.textContent?.trim()?.substring(0, 200) || '',
            className: element.className
          });
        }
        
        if (events.length > 0) {
          allResults.push({
            type: 'events',
            data: events
          });
        }
      }
      
      return allResults;
    });

    if (results.length > 0) {
      console.log('🎯 查询结果:');
      console.log('============');
      
      results.forEach((result, index) => {
        if (result.type === 'events') {
          console.log(`\n事件数据:`);
          result.data.forEach((event, i) => {
            console.log(`  ${i + 1}. ${event.text}`);
          });
        } else {
          console.log(`\n表格 ${index + 1} (共 ${result.totalRows} 行):`);
          
          if (result.headers.length > 0) {
            console.log(`列头: ${result.headers.join(' | ')}`);
            console.log('-'.repeat(result.headers.join(' | ').length));
          }
          
          result.rows.forEach((row, rowIndex) => {
            console.log(`${rowIndex + 1}: ${row.join(' | ')}`);
          });
        }
      });
    } else {
      console.log('❌ 未找到查询结果表格');
      
      // 输出页面调试信息
      console.log('\n🔍 页面调试信息:');
      console.log(`页面内容片段: ${searchStats.bodySnippet}`);
    }

    // 保存截图
    console.log('\n📸 保存页面截图...');
    await page.screenshot({ 
      path: '/tmp/ford-splunk-authstatuschange-result.png', 
      fullPage: true 
    });
    console.log('💾 截图已保存到: /tmp/ford-splunk-authstatuschange-result.png');

    // 保存完整HTML用于分析
    const pageContent = await page.content();
    const fs = await import('fs');
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const htmlFile = `/tmp/ford-splunk-results-${timestamp}.html`;
    fs.writeFileSync(htmlFile, pageContent);
    console.log(`💾 完整页面HTML已保存到: ${htmlFile}`);

    console.log('\n🎉 查询 "index=* authstatuschange" 执行完成!');
    console.log(`🔗 查询URL: ${searchUrl}`);
    
    await browser.disconnect();

  } catch (error) {
    console.error('❌ 查询执行失败:', error.message);
    console.error('完整错误:', error);
  }
}

// 执行查询
executeQueryViaURL();
