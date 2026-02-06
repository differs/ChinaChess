const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();

  console.log('=== China Chess UI Test ===\n');

  // 测试 1: 加载页面
  console.log('Test 1: Loading page...');
  await page.goto('http://localhost:5173');
  await page.waitForTimeout(2000);

  const title = await page.locator('h1').textContent();
  console.log(`  Title: ${title || 'Not found'}`);

  // 测试 2: 检查教程
  console.log('\nTest 2: Checking tutorial...');
  const tutorialVisible = await page.locator('.tutorial-modal').isVisible();
  console.log(`  Tutorial visible: ${tutorialVisible}`);

  if (tutorialVisible) {
    // 关闭教程
    await page.locator('button:has-text("完成")').click();
    await page.waitForTimeout(500);
    console.log('  Tutorial closed');
  }

  // 测试 3: 检查棋盘
  console.log('\nTest 3: Checking board...');
  const boardVisible = await page.locator('.board').isVisible();
  console.log(`  Board visible: ${boardVisible}`);

  const squareCount = await page.locator('.square').count();
  console.log(`  Square count: ${squareCount} (expected: 90)`);

  // 测试 4: 检查按钮
  console.log('\nTest 4: Checking buttons...');
  const newGameBtn = await page.locator('button:has-text("新局")').isVisible();
  const undoBtn = await page.locator('button:has-text("悔棋")').isVisible();
  const aiBtn = await page.locator('button:has-text("AI走")').isVisible();
  const resignBtn = await page.locator('button:has-text("认输")').isVisible();

  console.log(`  New Game button: ${newGameBtn}`);
  console.log(`  Undo button: ${undoBtn}`);
  console.log(`  AI Move button: ${aiBtn}`);
  console.log(`  Resign button: ${resignBtn}`);

  // 测试 5: 检查评估条
  console.log('\nTest 5: Checking eval bar...');
  const evalVisible = await page.locator('.eval-bar').isVisible();
  console.log(`  Eval bar visible: ${evalVisible}`);

  // 测试 6: 检查是否显示 NaN
  console.log('\nTest 6: Checking for NaN...');
  const content = await page.content();
  const hasNaN = content.includes('NaN');
  const hasInfinity = content.includes('Infinity');
  console.log(`  Has NaN: ${hasNaN}`);
  console.log(`  Has Infinity: ${hasInfinity}`);

  // 测试 7: 计时器
  console.log('\nTest 7: Checking timer...');
  const timerVisible = await page.locator('.timer').isVisible();
  console.log(`  Timer visible: ${timerVisible}`);

  // 测试 8: 检查点击交互
  console.log('\nTest 8: Testing click interaction...');
  const firstSquare = page.locator('[data-testid="square-0-0"]');
  await firstSquare.click();
  await page.waitForTimeout(200);

  const hasSelectedClass = await firstSquare.evaluate(el => el.className.includes('selected'));
  console.log(`  First square selected after click: ${hasSelectedClass}`);

  // 测试结果汇总
  console.log('\n=== Test Results ===');
  const allPassed = boardVisible && squareCount === 90 && newGameBtn && !hasNaN;

  if (allPassed) {
    console.log('✅ All critical tests passed!');
  } else {
    console.log('❌ Some tests failed');
  }

  await browser.close();
})();
