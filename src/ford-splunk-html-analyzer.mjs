#!/usr/bin/env node

import * as cheerio from 'cheerio';
import { readFileSync, writeFileSync } from 'fs';

// Ford Splunk HTML结构分析器
class FordSplunkHTMLAnalyzer {
  
  // 分析搜索页面的关键元素
  analyzeSearchPage(htmlContent) {
    const $ = cheerio.load(htmlContent);
    
    console.log('🔍 Ford Splunk搜索页面结构分析');
    console.log('==============================');
    
    // 1. 搜索输入框
    console.log('\n📝 搜索输入框识别:');
    const searchSelectors = [
      'textarea[data-test="search-input"]',
      '.search-field textarea',
      '#search-input',
      'textarea[placeholder*="search"]',
      'input[placeholder*="search"]',
      'textarea.ace_text-input',
      '.ace_editor textarea'
    ];
    
    searchSelectors.forEach(selector => {
      const elements = $(selector);
      if (elements.length > 0) {
        console.log(`✅ 找到: ${selector} (${elements.length}个)`);
        elements.each((i, el) => {
          const $el = $(el);
          console.log(`   - ID: ${$el.attr('id') || 'N/A'}`);
          console.log(`   - Class: ${$el.attr('class') || 'N/A'}`);
          console.log(`   - Placeholder: ${$el.attr('placeholder') || 'N/A'}`);
        });
      }
    });
    
    // 2. 搜索按钮
    console.log('\n🔘 搜索按钮识别:');
    const buttonSelectors = [
      'button[data-test="search-button"]',
      'button[title*="Search"]',
      'button.search-button',
      '.search-controls button',
      'button:contains("Search")',
      'input[type="submit"][value*="Search"]'
    ];
    
    buttonSelectors.forEach(selector => {
      const elements = $(selector);
      if (elements.length > 0) {
        console.log(`✅ 找到: ${selector} (${elements.length}个)`);
      }
    });
    
    // 3. 结果表格结构
    console.log('\n📊 结果表格结构:');
    const tableSelectors = [
      'table.results-table',
      '.results-table-wrapper table',
      '[data-test="results-table"]',
      '.search-results table',
      'table[class*="result"]'
    ];
    
    tableSelectors.forEach(selector => {
      const tables = $(selector);
      if (tables.length > 0) {
        console.log(`✅ 找到表格: ${selector} (${tables.length}个)`);
        tables.each((i, table) => {
          const $table = $(table);
          const headers = $table.find('th, thead td');
          console.log(`   表格 ${i+1}: ${headers.length} 列`);
          if (headers.length > 0) {
            const headerTexts = headers.map((j, h) => $(h).text().trim()).get();
            console.log(`   列头: ${headerTexts.slice(0, 5).join(', ')}`);
          }
        });
      }
    });
    
    // 4. 事件结果容器
    console.log('\n📋 事件结果容器:');
    const resultSelectors = [
      '.results-container',
      '.events-results',
      '[data-test="events-viewer"]',
      '.search-results-wrapper',
      '[class*="event-row"]'
    ];
    
    resultSelectors.forEach(selector => {
      const elements = $(selector);
      if (elements.length > 0) {
        console.log(`✅ 找到: ${selector} (${elements.length}个)`);
      }
    });
    
    // 5. 统计信息
    console.log('\n📈 统计信息元素:');
    const statsSelectors = [
      '[data-test*="event-count"]',
      '.search-job-inspector',
      '.job-status',
      '[class*="stats"]',
      '[class*="count"]'
    ];
    
    statsSelectors.forEach(selector => {
      const elements = $(selector);
      if (elements.length > 0) {
        console.log(`✅ 找到: ${selector} (${elements.length}个)`);
      }
    });
    
    return this.extractStructureInfo($);
  }
  
  // 提取结构化信息
  extractStructureInfo($) {
    return {
      searchInputs: $('textarea, input[type="text"]').length,
      buttons: $('button').length,
      tables: $('table').length,
      forms: $('form').length,
      dataElements: $('[data-test]').length,
      classElements: {
        search: $('[class*="search"]').length,
        result: $('[class*="result"]').length,
        event: $('[class*="event"]').length,
        table: $('[class*="table"]').length
      }
    };
  }
  
  // 分析查询结果HTML
  analyzeQueryResults(htmlContent) {
    const $ = cheerio.load(htmlContent);
    
    console.log('\n🎯 查询结果分析:');
    console.log('================');
    
    // 提取事件数据
    const events = this.extractEvents($);
    console.log(`找到 ${events.length} 个事件`);
    
    // 提取表格数据  
    const tableData = this.extractTableData($);
    console.log(`找到 ${tableData.length} 个表格`);
    
    // 提取统计信息
    const stats = this.extractStatistics($);
    console.log(`统计信息: ${JSON.stringify(stats, null, 2)}`);
    
    return { events, tableData, stats };
  }
  
  // 提取事件数据
  extractEvents($) {
    const events = [];
    
    // 尝试多种事件提取方式
    $('[class*="event"], [data-test*="event"], tr').each((i, el) => {
      const $el = $(el);
      const eventData = {};
      
      // 从表格行提取
      if (el.tagName === 'tr') {
        $el.find('td').each((j, td) => {
          const $td = $(td);
          const text = $td.text().trim();
          if (text) {
            eventData[`field_${j}`] = text;
          }
        });
      }
      
      // 从div提取
      if (el.tagName === 'div') {
        const text = $el.text().trim();
        if (text && text.length > 10) {
          eventData.content = text;
        }
      }
      
      if (Object.keys(eventData).length > 0) {
        events.push(eventData);
      }
    });
    
    return events.slice(0, 50); // 限制结果数量
  }
  
  // 提取表格数据
  extractTableData($) {
    const tables = [];
    
    $('table').each((i, table) => {
      const $table = $(table);
      const tableInfo = {
        index: i,
        headers: [],
        rows: []
      };
      
      // 提取表头
      $table.find('th, thead td').each((j, header) => {
        tableInfo.headers.push($(header).text().trim());
      });
      
      // 提取行数据
      $table.find('tbody tr, tr').slice(0, 10).each((k, row) => {
        const $row = $(row);
        const rowData = [];
        $row.find('td').each((l, cell) => {
          rowData.push($(cell).text().trim());
        });
        if (rowData.length > 0) {
          tableInfo.rows.push(rowData);
        }
      });
      
      if (tableInfo.headers.length > 0 || tableInfo.rows.length > 0) {
        tables.push(tableInfo);
      }
    });
    
    return tables;
  }
  
  // 提取统计信息
  extractStatistics($) {
    const stats = {};
    
    // 查找常见的统计元素
    $('[class*="count"], [class*="stat"], [data-test*="count"], [data-test*="stat"]').each((i, el) => {
      const $el = $(el);
      const text = $el.text().trim();
      const className = $el.attr('class') || '';
      const dataTest = $el.attr('data-test') || '';
      
      if (text && /\d+/.test(text)) {
        const key = dataTest || className.split(' ')[0] || `stat_${i}`;
        stats[key] = text;
      }
    });
    
    return stats;
  }
}

// 如果直接运行此脚本
if (import.meta.url === `file://${process.argv[1]}`) {
  const analyzer = new FordSplunkHTMLAnalyzer();
  
  // 示例HTML分析（需要实际的HTML内容）
  console.log('📝 Ford Splunk HTML分析器就绪');
  console.log('使用方法:');
  console.log('1. analyzer.analyzeSearchPage(htmlContent) - 分析搜索页面');
  console.log('2. analyzer.analyzeQueryResults(htmlContent) - 分析查询结果');
}

export { FordSplunkHTMLAnalyzer };
