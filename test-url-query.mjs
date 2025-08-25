#!/usr/bin/env node

import puppeteer from 'puppeteer';

async function testURLQuery() {
    console.log('🔍 测试URL直接查询');
    console.log('==================');
    
    try {
        const browser = await puppeteer.connect({
            browserURL: 'http://127.0.0.1:9222'
        });
        
        console.log('✅ 连接Chrome成功');
        
        const pages = await browser.pages();
        const page = pages[0] || await browser.newPage();
        
        // 构建查询URL
        const query = 'search index=* authstatuschange';
        const encodedQuery = encodeURIComponent(query);
        const sid = Date.now() + '.' + Math.floor(Math.random() * 100000000);
        const searchUrl = `https://splunkcn.ford.com.cn:8000/en-US/app/app_cnccd/search?q=${encodedQuery}&sid=${sid}&display.page.search.mode=smart&dispatch.sample_ratio=1&earliest=-15m&latest=now`;
        
        console.log('🔗 查询URL:');
        console.log(searchUrl);
        console.log('');
        
        // 导航到查询URL
        console.log('📍 导航到查询页面...');
        await page.goto(searchUrl, { waitUntil: 'domcontentloaded', timeout: 30000 });
        
        console.log('✅ 页面加载成功');
        console.log(`📄 当前URL: ${page.url()}`);
        console.log(`📄 页面标题: ${await page.title()}`);
        console.log('');
        
        // 等待页面完全加载
        console.log('⏳ 等待搜索结果...');
        await new Promise(resolve => setTimeout(resolve, 10000));
        
        // 检查页面内容
        const pageText = await page.evaluate(() => {
            return document.body.textContent.substring(0, 1000);
        });
        
        console.log('📝 页面内容片段:');
        console.log(pageText);
        console.log('');
        
        // 截图
        await page.screenshot({ path: '/tmp/url-query-test.png', fullPage: false });
        console.log('📸 截图保存到: /tmp/url-query-test.png');
        
        await browser.disconnect();
        
    } catch (error) {
        console.error('❌ 错误:', error.message);
    }
}

testURLQuery();
