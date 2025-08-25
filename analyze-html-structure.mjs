#!/usr/bin/env node

import puppeteer from 'puppeteer';
import * as cheerio from 'cheerio';

async function analyzeFordSplunkHTML() {
    console.log('🔍 Ford Splunk HTML结构分析工具');
    console.log('==============================');
    
    try {
        // 连接到已有的Chrome实例
        const browser = await puppeteer.connect({
            browserURL: 'http://127.0.0.1:9222'
        });
        
        const pages = await browser.pages();
        const page = pages[0] || await browser.newPage();
        
        // 导航到Ford Splunk搜索页面
        console.log('📍 导航到Ford Splunk搜索页面...');
        await page.goto('https://splunkcn.ford.com.cn:8000/en-US/app/app_cnccd/search', {
            waitUntil: 'networkidle0',
            timeout: 30000
        });
        
        // 等待页面加载
        await page.waitForTimeout(3000);
        
        console.log('📄 当前页面信息:');
        const title = await page.title();
        const url = page.url();
        console.log(`标题: ${title}`);
        console.log(`URL: ${url}`);
        console.log('');
        
        // 获取页面HTML
        const html = await page.content();
        const $ = cheerio.load(html);
        
        console.log('🔍 分析页面结构:');
        console.log('================');
        
        // 查找搜索输入框
        console.log('📝 搜索输入框:');
        const searchInputs = $('textarea, input[type="text"]').filter((i, el) => {
            const text = $(el).attr('placeholder') || $(el).attr('data-test') || $(el).attr('id') || $(el).attr('class') || '';
            return text.toLowerCase().includes('search') || text.toLowerCase().includes('query');
        });
        
        searchInputs.each((i, el) => {
            const $el = $(el);
            console.log(`  - ${el.tagName}: ${JSON.stringify({
                id: $el.attr('id'),
                class: $el.attr('class'),
                placeholder: $el.attr('placeholder'),
                'data-test': $el.attr('data-test')
            })}`);
        });
        
        // 查找搜索按钮
        console.log('');
        console.log('🔘 搜索按钮:');
        const searchButtons = $('button, input[type="submit"]').filter((i, el) => {
            const text = $(el).text() || $(el).attr('value') || $(el).attr('title') || $(el).attr('data-test') || '';
            return text.toLowerCase().includes('search') || text.toLowerCase().includes('submit');
        });
        
        searchButtons.each((i, el) => {
            const $el = $(el);
            console.log(`  - ${el.tagName}: ${JSON.stringify({
                text: $el.text().trim(),
                class: $el.attr('class'),
                'data-test': $el.attr('data-test'),
                value: $el.attr('value')
            })}`);
        });
        
        // 查找结果容器
        console.log('');
        console.log('📊 结果容器:');
        const resultContainers = $('[class*="result"], [class*="table"], [class*="data"], [id*="result"], [id*="table"]');
        resultContainers.slice(0, 5).each((i, el) => {
            const $el = $(el);
            console.log(`  - ${el.tagName}: ${JSON.stringify({
                id: $el.attr('id'),
                class: $el.attr('class'),
                childrenCount: $el.children().length
            })}`);
        });
        
        // 查找表格结构
        console.log('');
        console.log('📋 表格结构:');
        const tables = $('table');
        tables.slice(0, 3).each((i, el) => {
            const $el = $(el);
            const headers = $el.find('th, thead td').map((j, header) => $(header).text().trim()).get();
            console.log(`  - 表格 ${i + 1}: ${headers.length} 列`);
            if (headers.length > 0) {
                console.log(`    列头: ${JSON.stringify(headers.slice(0, 5))}`);
            }
        });
        
        // 查找Splunk特定元素
        console.log('');
        console.log('🎯 Splunk特定元素:');
        const splunkElements = $('[class*="splunk"], [id*="splunk"], [data*="splunk"]');
        splunkElements.slice(0, 5).each((i, el) => {
            const $el = $(el);
            console.log(`  - ${el.tagName}: ${JSON.stringify({
                id: $el.attr('id'),
                class: $el.attr('class')?.split(' ').slice(0, 3).join(' ')
            })}`);
        });
        
        // 保存完整HTML到文件进行详细分析
        const fs = await import('fs');
        const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
        const filename = `/tmp/ford-splunk-html-${timestamp}.html`;
        fs.writeFileSync(filename, html);
        console.log('');
        console.log(`💾 完整HTML已保存到: ${filename}`);
        
        await browser.disconnect();
        
    } catch (error) {
        console.error('❌ 分析失败:', error.message);
    }
}

analyzeFordSplunkHTML();
