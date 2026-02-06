#!/usr/bin/env node
/**
 * Simplified China Chess UI Test
 */

const { chromium } = require('playwright');

const PORT = 5180;
const BASE_URL = `http://127.0.0.1:${PORT}`;

async function test() {
  console.log('=== China Chess UI Test ===\n');

  let browser;
  try {
    browser = await chromium.launch({
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage']
    });

    const page = await browser.newPage();

    // 收集控制台错误
    const errors = [];
    page.on('console', msg => {
      if (msg.type() === 'error') {
        errors.push(msg.text());
      }
    });

    page.on('pageerror', err => {
      errors.push(err.message);
    });

    console.log('1. 访问页面...');
    await page.goto(BASE_URL, { timeout: 60000, waitUntil: 'load' });
    console.log('   页面加载完成');

    // 等待 JavaScript 执行
    await page.waitForTimeout(5000);

    console.log('2. 检查页面内容...');
    
    // 检查 HTML
    const html = await page.content();
    console.log(`   HTML 长度: ${html.length}`);
    
    // 检查 #root
    const root = await page.$('#root');
    if (root) {
      const rootHtml = await root.innerHTML();
      console.log(`   #root 内容长度: ${rootHtml.length}`);
      console.log(`   #root 前100字符: ${rootHtml.substring(0, 100)}`);
    } else {
      console.log('   #root 不存在!');
    }

    // 检查标题
    const title = await page.title();
    console.log(`   页面标题: ${title}`);

    // 打印错误
    if (errors.length > 0) {
      console.log('\n3. 控制台错误:');
      errors.forEach((e, i) => console.log(`   ${i + 1}. ${e.substring(0, 200)}`));
    } else {
      console.log('\n3. 无控制台错误 ✓');
    }

    // 检查元素
    console.log('\n4. 检查 UI 元素:');
    const checks = [
      { selector: '.board', name: '棋盘' },
      { selector: '.square', name: '格子' },
      { selector: 'h1', name: '标题' },
      { selector: '.eval-bar', name: '评估条' },
      { selector: '.timer', name: '计时器' },
      { selector: '.tutorial-modal', name: '教程' },
    ];

    for (const check of checks) {
      const el = await page.$(check.selector);
      if (el) {
        const visible = await el.isVisible();
        console.log(`   ${check.name}: ${visible ? '可见 ✓' : '存在但不可见'}`);
      } else {
        console.log(`   ${check.name}: 不存在 ✗`);
      }
    }

    console.log('\n=== 测试完成 ===');

  } catch (e) {
    console.error('错误:', e.message);
  } finally {
    if (browser) await browser.close();
  }
}

test();
