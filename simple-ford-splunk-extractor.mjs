#!/usr/bin/env node

import puppeteer from 'puppeteer';
import fs from 'fs';

async function simpleFordSplunkExtract() {
  console.log('🔍 Simple Ford Splunk AuthStatusChange Extractor');
  console.log('================================================');

  let browser;
  try {
    // 尝试连接到现有Chrome实例
    try {
      browser = await puppeteer.connect({
        browserURL: 'http://127.0.0.1:9222'
      });
      console.log('✅ Connected to existing Chrome instance');
    } catch (e) {
      console.log('🚀 Launching new Chrome instance...');
      browser = await puppeteer.launch({
        headless: false,
        args: [
          '--remote-debugging-port=9222',
          '--disable-blink-features=AutomationControlled',
          '--disable-web-security'
        ]
      });
    }

    const page = await browser.newPage();

    // 设置用户代理和其他必要的header
    await page.setUserAgent('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/139.0.0.0 Safari/537.36');

    console.log('🌐 Navigating to Ford Splunk...');

    // 首先导航到Ford Splunk主页面以确保认证
    const baseUrl = 'https://splunkcn.ford.com.cn:8000/en-US/app/app_cnccd/search';
    
    try {
      await page.goto(baseUrl, {
        waitUntil: 'networkidle0',
        timeout: 30000
      });

      console.log(`📄 Current page: ${page.url()}`);
      console.log(`📄 Page title: ${await page.title()}`);

      // 检查是否需要登录
      const loginRequired = await page.evaluate(() => {
        return document.body.textContent.toLowerCase().includes('login') || 
               document.body.textContent.toLowerCase().includes('sign in') ||
               document.querySelector('input[type="password"]') !== null;
      });

      if (loginRequired) {
        console.log('🔐 Login required. Please log in manually in the Chrome browser window and press Enter here to continue...');
        
        // 等待用户手动登录
        await new Promise(resolve => {
          process.stdin.resume();
          process.stdin.on('data', () => {
            process.stdin.pause();
            resolve();
          });
        });

        console.log('⏭️ Continuing after manual login...');
      }

      // 构建查询URL
      const query = 'search index=* authstatuschange';
      const encodedQuery = encodeURIComponent(query);
      const sid = Date.now() + '.' + Math.floor(Math.random() * 100000000);
      
      const searchUrl = `https://splunkcn.ford.com.cn:8000/en-US/app/app_cnccd/search?q=${encodedQuery}&sid=${sid}&display.page.search.mode=smart&dispatch.sample_ratio=1&earliest=-4h&latest=now`;

      console.log('🔗 Query URL:');
      console.log(searchUrl);

      // 导航到查询页面
      console.log('📍 Executing search query...');
      await page.goto(searchUrl, {
        waitUntil: 'domcontentloaded',
        timeout: 60000
      });

      console.log('⏳ Waiting for search results...');
      await new Promise(resolve => setTimeout(resolve, 15000)); // 等待15秒

      // 取页面截图
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
      const screenshotPath = `/tmp/ford-splunk-${timestamp}.png`;
      await page.screenshot({ path: screenshotPath, fullPage: true });
      console.log(`📸 Screenshot saved: ${screenshotPath}`);

      // 提取页面内容
      console.log('📊 Extracting page content...');
      
      const pageContent = await page.evaluate(() => {
        const result = {
          url: window.location.href,
          title: document.title,
          timestamp: new Date().toISOString(),
          searchInfo: {
            totalEvents: 'Unknown',
            searchTime: 'Unknown'
          },
          content: {
            bodyText: document.body.textContent || '',
            htmlStructure: {
              tables: document.querySelectorAll('table').length,
              divs: document.querySelectorAll('div').length,
              spans: document.querySelectorAll('span').length
            }
          },
          authStatusChangeMatches: []
        };

        // 搜索包含authstatuschange的文本
        const bodyText = result.content.bodyText;
        const lines = bodyText.split('\n');
        
        lines.forEach((line, index) => {
          if (line.toLowerCase().includes('authstatuschange')) {
            result.authStatusChangeMatches.push({
              lineNumber: index + 1,
              content: line.trim()
            });
          }
        });

        // 尝试提取搜索统计信息
        const eventMatch = bodyText.match(/(\d+(?:,\d+)*)\s*events?/i);
        if (eventMatch) {
          result.searchInfo.totalEvents = eventMatch[1];
        }

        const timeMatch = bodyText.match(/in\s*([\d.]+)\s*seconds?/i);
        if (timeMatch) {
          result.searchInfo.searchTime = timeMatch[1] + ' seconds';
        }

        return result;
      });

      // 保存提取的数据
      const dataFile = `/tmp/ford-splunk-data-${timestamp}.json`;
      fs.writeFileSync(dataFile, JSON.stringify(pageContent, null, 2));

      console.log('\n📈 Extraction Results:');
      console.log(`   Page URL: ${pageContent.url}`);
      console.log(`   Page Title: ${pageContent.title}`);
      console.log(`   Total Events: ${pageContent.searchInfo.totalEvents}`);
      console.log(`   Search Time: ${pageContent.searchInfo.searchTime}`);
      console.log(`   AuthStatusChange Matches: ${pageContent.authStatusChangeMatches.length}`);

      if (pageContent.authStatusChangeMatches.length > 0) {
        console.log('\n📋 AuthStatusChange Content Preview:');
        pageContent.authStatusChangeMatches.slice(0, 5).forEach((match, index) => {
          console.log(`   ${index + 1}. ${match.content.substring(0, 100)}...`);
        });
      }

      // 生成Copilot分析报告
      const copilotReport = `# Ford Splunk AuthStatusChange Analysis

## Query Information
- **URL**: ${pageContent.url}
- **Query**: index=* authstatuschange
- **Execution Time**: ${pageContent.timestamp}
- **Search Results**: ${pageContent.searchInfo.totalEvents} events in ${pageContent.searchInfo.searchTime}

## Key Findings
- **AuthStatusChange Matches Found**: ${pageContent.authStatusChangeMatches.length}

## Sample Data
${pageContent.authStatusChangeMatches.slice(0, 10).map((match, index) => 
`### Match ${index + 1}
\`\`\`
${match.content}
\`\`\``).join('\n\n')}

## Page Structure
- Tables: ${pageContent.content.htmlStructure.tables}
- Divs: ${pageContent.content.htmlStructure.divs}
- Spans: ${pageContent.content.htmlStructure.spans}

## Analysis Request
Please analyze this Ford Splunk data to identify:
1. Authentication status change patterns
2. Security-relevant events
3. Time-based trends
4. Anomalous activities
5. User behavior patterns

## Raw Data
\`\`\`json
${JSON.stringify(pageContent.authStatusChangeMatches, null, 2)}
\`\`\`
`;

      const copilotFile = `/tmp/ford-splunk-copilot-${timestamp}.md`;
      fs.writeFileSync(copilotFile, copilotReport);

      console.log(`\n💾 Files Generated:`);
      console.log(`   • Raw Data: ${dataFile}`);
      console.log(`   • Screenshot: ${screenshotPath}`);
      console.log(`   • Copilot Report: ${copilotFile}`);

      console.log(`\n🎉 Extraction completed successfully!`);
      
      return {
        success: true,
        dataFile,
        screenshotPath,
        copilotFile,
        matches: pageContent.authStatusChangeMatches.length,
        totalEvents: pageContent.searchInfo.totalEvents
      };

    } catch (navError) {
      console.error('❌ Navigation error:', navError.message);
      return { success: false, error: navError.message };
    }

  } catch (error) {
    console.error('❌ Extraction failed:', error.message);
    return { success: false, error: error.message };
  } finally {
    if (browser) {
      await browser.close();
    }
  }
}

// 执行提取
simpleFordSplunkExtract().then(result => {
  if (result.success) {
    console.log('\n✅ Ford Splunk extraction completed successfully');
    console.log(`📊 Found ${result.matches} authstatuschange matches`);
    console.log(`🔗 Total events: ${result.totalEvents}`);
  } else {
    console.log('\n❌ Extraction failed:', result.error);
  }
});
