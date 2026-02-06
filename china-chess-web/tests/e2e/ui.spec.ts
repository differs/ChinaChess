import { test, expect, beforeAll, afterAll } from '@playwright/test';

test.describe('China Chess UI Tests', () => {
  test.beforeAll(async () => {
    // 确保服务已启动
  });

  test('should load main page and display title', async ({ page }) => {
    await page.goto('http://localhost:5173');
    await expect(page.locator('h1')).toContainText('象棋');
  });

  test('should display tutorial modal on first visit', async ({ page }) => {
    await page.goto('http://localhost:5173');
    await expect(page.locator('.tutorial-modal')).toBeVisible({ timeout: 5000 });
  });

  test('should close tutorial when clicking complete button', async ({ page }) => {
    await page.goto('http://localhost:5173');
    await expect(page.locator('.tutorial-modal')).toBeVisible({ timeout: 5000 });

    // 点击完成按钮
    await page.locator('button:has-text("完成")').click();

    // 验证教程关闭
    await expect(page.locator('.tutorial-modal')).not.toBeVisible({ timeout: 3000 });
  });

  test('should display board after tutorial closed', async ({ page }) => {
    await page.goto('http://localhost:5173');
    await page.locator('button:has-text("完成")').click();
    await page.waitForTimeout(500);

    await expect(page.locator('.board')).toBeVisible();
  });

  test('should have 90 squares on board', async ({ page }) => {
    await page.goto('http://localhost:5173');
    await page.locator('button:has-text("完成")').click();
    await page.waitForTimeout(500);

    // 棋盘应该有 90 个格子 (9x10)
    const squares = page.locator('.square');
    await expect(squares).toHaveCount(90);
  });

  test('should toggle theme when clicking theme button', async ({ page }) => {
    await page.goto('http://localhost:5173');
    await page.locator('button:has-text("完成")').click();
    await page.waitForTimeout(500);

    // 获取初始背景色
    const initialBg = await page.evaluate(() =>
      getComputedStyle(document.body).backgroundColor
    );

    // 点击主题切换按钮
    await page.locator('button[title*="深色"], button[title*="浅色"], button:has-text("深色"), button:has-text("浅色")').first().click();

    await page.waitForTimeout(300);

    // 验证背景色变化
    const newBg = await page.evaluate(() =>
      getComputedStyle(document.body).backgroundColor
    );
    expect(newBg).not.toBe(initialBg);
  });

  test('should display timer component', async ({ page }) => {
    await page.goto('http://localhost:5173');
    await page.locator('button:has-text("完成")').click();
    await page.waitForTimeout(500);

    const timer = page.locator('.timer');
    await expect(timer).toBeVisible();
  });

  test('should display move history', async ({ page }) => {
    await page.goto('http://localhost:5173');
    await page.locator('button:has-text("完成")').click();
    await page.waitForTimeout(500);

    const moveHistory = page.locator('.move-history, .history');
    await expect(moveHistory.first()).toBeVisible();
  });

  test('should have new game button', async ({ page }) => {
    await page.goto('http://localhost:5173');
    await page.locator('button:has-text("完成")').click();
    await page.waitForTimeout(500);

    const newGameBtn = page.locator('button:has-text("新局"), button:has-text("重新开始")');
    await expect(newGameBtn.first()).toBeVisible();
  });

  test('should have undo button', async ({ page }) => {
    await page.goto('http://localhost:5173');
    await page.locator('button:has-text("完成")').click();
    await page.waitForTimeout(500);

    const undoBtn = page.locator('button:has-text("悔棋")');
    await expect(undoBtn).toBeVisible();
  });

  test('should have AI move button', async ({ page }) => {
    await page.goto('http://localhost:5173');
    await page.locator('button:has-text("完成")').click();
    await page.waitForTimeout(500);

    const aiBtn = page.locator('button:has-text("AI走"), button:has-text("电脑走")');
    await expect(aiBtn.first()).toBeVisible();
  });

  test('should have difficulty selector', async ({ page }) => {
    await page.goto('http://localhost:5173');
    await page.locator('button:has-text("完成")').click();
    await page.waitForTimeout(500);

    const diffBtn = page.locator('button:has-text("难度"), button:has-text("初级")');
    await expect(diffBtn.first()).toBeVisible();
  });

  test('should change difficulty when clicked', async ({ page }) => {
    await page.goto('http://localhost:5173');
    await page.locator('button:has-text("完成")').click();
    await page.waitForTimeout(500);

    // 点击难度按钮
    await page.locator('button:has-text("难度")').click();
    await page.locator('button:has-text("高级")').click();

    // 验证显示 toast 消息
    await expect(page.locator('text=已切换至高级难度')).toBeVisible({ timeout: 3000 });
  });

  test('should navigate between tabs', async ({ page }) => {
    await page.goto('http://localhost:5173');
    await page.locator('button:has-text("完成")').click();
    await page.waitForTimeout(500);

    // 点击分析标签
    const analysisTab = page.locator('button:has-text("分析"), a:has-text("分析")');
    if (await analysisTab.first().isVisible()) {
      await analysisTab.first().click();
      await expect(page.locator('text=局面分析, 评估')).toBeVisible({ timeout: 3000 });
    }
  });

  test('should highlight piece when clicked', async ({ page }) => {
    await page.goto('http://localhost:5173');
    await page.locator('button:has-text("完成")').click();
    await page.waitForTimeout(500);

    // 点击红方车位置 (左上角 a1 = 0-0)
    const pieceSquare = page.locator('[data-testid="square-0-0"]');
    await pieceSquare.click();

    // 验证被选中（应该有 selected 类）
    await expect(pieceSquare).toHaveClass(/selected/);
  });

  test('should display valid moves when piece selected', async ({ page }) => {
    await page.goto('http://localhost:5173');
    await page.locator('button:has-text("完成")').click();
    await page.waitForTimeout(500);

    // 点击红方车
    const pieceSquare = page.locator('[data-testid="square-0-0"]');
    await pieceSquare.click();

    // 验证有有效走法显示
    const validMoves = page.locator('.square.target, .square.valid');
    expect(await validMoves.count()).toBeGreaterThan(0);
  });

  test('should have eval bar', async ({ page }) => {
    await page.goto('http://localhost:5173');
    await page.locator('button:has-text("完成")').click();
    await page.waitForTimeout(500);

    const evalBar = page.locator('.eval-bar, .evaluation');
    await expect(evalBar.first()).toBeVisible();
  });

  test('should not display NaN in eval bar', async ({ page }) => {
    await page.goto('http://localhost:5173');
    await page.locator('button:has-text("完成")').click();
    await page.waitForTimeout(500);

    // 获取页面内容
    const content = await page.content();

    // 验证不包含 NaN
    expect(content).not.toContain('NaN');
    expect(content).not.toContain('Infinity');
  });
});

test.describe('Game Functionality', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('http://localhost:5173');
    await page.locator('button:has-text("完成")').click();
    await page.waitForTimeout(500);
  });

  test('should trigger AI move when AI button clicked', async ({ page }) => {
    // 点击 AI 走棋按钮
    const aiBtn = page.locator('button:has-text("AI走"), button:has-text("电脑走")').first();
    await aiBtn.click();

    // 等待一下让 AI 思考
    await page.waitForTimeout(2000);

    // 检查界面仍然正常
    await expect(page.locator('.board')).toBeVisible();
  });

  test('should display toast when difficulty changed', async ({ page }) => {
    await page.locator('button:has-text("难度")').click();
    await page.locator('button:has-text("中级")').click();

    // 验证 toast 显示
    await expect(page.locator('.toast, text=已切换')).toBeVisible({ timeout: 3000 });
  });

  test('should handle resign correctly', async ({ page }) => {
    // 点击认输按钮
    const resignBtn = page.locator('button:has-text("认输")');
    await resignBtn.click();

    // 确认对话框
    page.on('dialog', async dialog => {
      if (dialog.message().includes('认输')) {
        await dialog.accept();
      }
    });

    await resignBtn.click();
    await page.waitForTimeout(500);

    // 验证游戏状态变化
    const content = await page.content();
    expect(content).toContain('黑方');
  });
});

test.describe('Responsive Design', () => {
  test('should render on mobile viewport', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    await page.goto('http://localhost:5173');
    await page.locator('button:has-text("完成")').click();
    await page.waitForTimeout(500);

    // 棋盘应该仍然可见
    await expect(page.locator('.board')).toBeVisible();
  });

  test('should render on tablet viewport', async ({ page }) => {
    await page.setViewportSize({ width: 768, height: 1024 });
    await page.goto('http://localhost:5173');
    await page.locator('button:has-text("完成")').click();
    await page.waitForTimeout(500);

    await expect(page.locator('.board')).toBeVisible();
  });

  test('should render on desktop viewport', async ({ page }) => {
    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.goto('http://localhost:5173');
    await page.locator('button:has-text("完成")').click();
    await page.waitForTimeout(500);

    await expect(page.locator('.board')).toBeVisible();
  });
});
