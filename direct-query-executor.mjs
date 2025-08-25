#!/usr/bin/env node

import puppeteer from 'puppeteer';

async function executeAuthStatusChangeQuery() {
  console.log('🔍 直接执行Ford Splunk查询: index=* authstatuschange');
  console.log('================================================');

  try {
    // 连接到现有的Chrome实例
    const browser = await puppeteer.connect({
      browserURL: 'http://127.0.0.1:9222'
    });

    console.log('✅ 已连接到Chrome实例');

    const pages = await browser.pages();
    const page = pages[0] || await browser.newPage();

    // 导航到Ford Splunk搜索页面
    console.log('📍 导航到Ford Splunk搜索页面...');
    await page.goto('https://splunkcn.ford.com.cn:8000/en-US/app/app_cnccd/search', {
      waitUntil: 'networkidle0',
      timeout: 30000
    });

    console.log(`📄 当前页面: ${page.url()}`);
    console.log(`📄 页面标题: ${await page.title()}`);

    // 等待搜索输入框
    console.log('🔍 等待搜索输入框...');
    
    const searchSelectors = [
      'textarea[data-test="search-input"]',
      '.search-field textarea',
      '#search-input',
      'textarea.ace_text-input',
      '.ace_editor textarea',
      'textarea[placeholder*="search"]'
    ];

    let searchInput = null;
    
    for (const selector of searchSelectors) {
      try {
        await page.waitForSelector(selector, { timeout: 5000 });
        searchInput = await page.$(selector);
        if (searchInput) {
          console.log(`✅ 找到搜索输入框: ${selector}`);
          break;
        }
      } catch (e) {
        console.log(`⚠️ 未找到: ${selector}`);
      }
    }

    if (!searchInput) {
      console.log('❌ 未找到搜索输入框，分析页面结构...');
      
      // 分析页面结构
      const pageContent = await page.content();
      const fs = await import('fs');
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
      const filename = `/tmp/ford-splunk-page-${timestamp}.html`;
      fs.writeFileSync(filename, pageContent);
      console.log(`💾 页面内容已保存到: ${filename}`);
      
      // 查找可能的输入框
      const allTextareas = await page.$$eval('textarea', elements => 
        elements.map(el => ({
          tagName: el.tagName,
          id: el.id,
          className: el.className,
          placeholder: el.placeholder,
          name: el.name
        }))
      );
      
      const allInputs = await page.$$eval('input[type="text"]', elements => 
        elements.map(el => ({
          tagName: el.tagName,
          id: el.id,
          className: el.className,
          placeholder: el.placeholder,
          name: el.name
        }))
      );
      
      console.log('📝 页面中的textarea元素:');
      console.log(JSON.stringify(allTextareas, null, 2));
      
      console.log('📝 页面中的text输入框:');
      console.log(JSON.stringify(allInputs, null, 2));
      
      await browser.disconnect();
      return;
    }

    // 执行查询
    const query = 'index=* authstatuschange';
    console.log(`🎯 执行查询: ${query}`);

    // 清空并输入查询
    await searchInput.click({ clickCount: 3 }); // 选择所有文本
    await page.keyboard.type(query);
    
    console.log('✅ 已输入查询');

    // 查找搜索按钮
    const searchButton = await page.$('button[data-test="search-button"]') ||
                        await page.$('.search-button') ||
                        await page.$('button[type="submit"]') ||
                        await page.$('button:contains("Search")');

    if (searchButton) {
      console.log('🔘 点击搜索按钮...');
      await searchButton.click();
    } else {
      console.log('🔘 按Enter键执行搜索...');
      await page.keyboard.press('Enter');
    }

    // 等待搜索执行
    console.log('⏳ 等待搜索结果...');
    await new Promise(resolve => setTimeout(resolve, 10000)); // 等待10秒

    // 分析结果
    console.log('📊 分析搜索结果...');
    
    const searchStats = await page.evaluate(() => {
      // 查找事件统计
      const statsText = document.body.textContent || '';
      const eventMatch = statsText.match(/(\d+(?:,\d+)*)\s*events?/i);
      const timeMatch = statsText.match(/in\s*([\d.]+)\s*seconds?/i);
      
      return {
        eventCount: eventMatch ? eventMatch[1] : 'Unknown',
        searchTime: timeMatch ? timeMatch[1] : 'Unknown',
        hasResults: statsText.includes('events') || document.querySelector('table') !== null
      };
    });

    console.log('📈 搜索统计:');
    console.log(`   事件数量: ${searchStats.eventCount}`);
    console.log(`   搜索时间: ${searchStats.searchTime} 秒`);
    console.log(`   有结果: ${searchStats.hasResults}`);

    // 提取表格数据
    const tableData = await page.evaluate(() => {
      const tables = document.querySelectorAll('table');
      const results = [];
      
      for (const table of tables) {
        const headers = Array.from(table.querySelectorAll('th')).map(th => th.textContent?.trim() || '');
        const rows = Array.from(table.querySelectorAll('tbody tr')).slice(0, 10).map(tr => 
          Array.from(tr.querySelectorAll('td')).map(td => td.textContent?.trim() || '')
        );
        
        if (headers.length > 0 && rows.length > 0) {
          results.push({ headers, rows: rows.slice(0, 5) }); // 只取前5行
        }
      }
      
      return results;
    });

    if (tableData.length > 0) {
      console.log('\n📋 查询结果 (前5行):');
      tableData.forEach((table, index) => {
        console.log(`\n表格 ${index + 1}:`);
        console.log(`列头: ${table.headers.join(' | ')}`);
        table.rows.forEach((row, rowIndex) => {
          console.log(`行 ${rowIndex + 1}: ${row.join(' | ')}`);
        });
      });
    } else {
      console.log('❌ 未找到表格数据');
    }

    // 截图保存
    console.log('\n📸 保存页面截图...');
    const screenshot = await page.screenshot({ path: '/tmp/ford-splunk-query-result.png', fullPage: false });
    console.log('💾 截图已保存到: /tmp/ford-splunk-query-result.png');

    console.log('\n🎉 查询 "index=* authstatuschange" 执行完成!');
    
    await browser.disconnect();

  } catch (error) {
    console.error('❌ 查询执行失败:', error.message);
    console.error('错误详情:', error);
  }
}

executeAuthStatusChangeQuery();
