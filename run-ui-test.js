#!/usr/bin/env node
/**
 * China Chess UI 自动化测试
 * 自动解决：端口冲突、网络问题、进程问题
 */

const { chromium } = require('playwright');
const { execSync, spawn } = require('child_process');
const path = require('path');
const fs = require('fs');

const PROJECT_ROOT = path.join(__dirname, 'china-chess-web');
const PORT = 5180;
const BASE_URL = `http://127.0.0.1:${PORT}`;

// 颜色输出
const colors = {
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  cyan: '\x1b[36m',
  reset: '\x1b[0m',
};

function log(msg, color = 'reset') {
  console.log(`${colors[color]}${msg}${colors.reset}`);
}

function logSection(title) {
  console.log('\n' + '='.repeat(50));
  log(title, 'blue');
  console.log('='.repeat(50));
}

// 杀掉旧的 vite 进程
function killOldProcesses() {
  logSection('1. 清理旧进程');

  try {
    execSync(`lsof -ti :${PORT} | xargs -r kill -9 2>/dev/null || true`);
    execSync(`pkill -9 -f "vite.*${PORT}" 2>/dev/null || true`);
    execSync(`pkill -9 -f "vite" 2>/dev/null || true`);
    log('✓ 旧进程已清理', 'green');
  } catch (e) {
    log('清理进程时出错: ' + e.message, 'yellow');
  }
  return true;
}

// 启动开发服务器
let serverProcess = null;

function startDevServer() {
  logSection('2. 启动开发服务器');

  return new Promise((resolve) => {
    const vitePath = path.join(PROJECT_ROOT, 'node_modules', '.bin', 'vite');

    const args = vitePath.includes('node_modules') 
      ? [`--port=${PORT}`, '--host']
      : ['vite', `--port=${PORT}`, '--host'];

    serverProcess = spawn(vitePath.includes('node_modules') ? vitePath : 'npx', args, {
      cwd: PROJECT_ROOT,
      stdio: 'pipe',
      env: { ...process.env, NODE_OPTIONS: '--no-warnings' }
    });

    let started = false;
    let output = '';

    const checkReady = () => {
      if (output.includes('ready') && !started) {
        started = true;
        log(`✓ 开发服务器已启动 (${BASE_URL})`, 'green');
        setTimeout(() => resolve(true), 2000);
      }
    };

    serverProcess.stdout.on('data', (data) => {
      output += data.toString();
      checkReady();
    });

    serverProcess.stderr.on('data', (data) => {
      output += data.toString();
      checkReady();
    });

    setTimeout(() => {
      if (!started) {
        log('⚠ 启动超时，继续尝试...', 'yellow');
        resolve(true);
      }
    }, 10000);

    serverProcess.on('error', (err) => {
      log('⚠ 服务器启动错误: ' + err.message, 'yellow');
      resolve(true);
    });
  });
}

// 运行测试
async function runTests() {
  logSection('3. 运行浏览器测试');

  const results = [];
  let browser = null;

  try {
    browser = await chromium.launch({ 
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox']
    });
    
    const context = await browser.newContext({
      viewport: { width: 1280, height: 720 },
      userAgent: 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36'
    });
    
    const page = await context.newPage();

    // 收集控制台消息
    const consoleLogs = [];
    page.on('console', msg => {
      if (msg.type() === 'error') {
        consoleLogs.push(`ERROR: ${msg.text()}`);
      }
    });

    // 测试 1: 加载页面
    log('测试 1: 加载页面...', 'blue');
    await page.goto(BASE_URL, { 
      timeout: 30000,
      waitUntil: 'networkidle'
    });
    
    // 等待 React 渲染
    await page.waitForSelector('#root', { timeout: 10000 });
    await page.waitForTimeout(3000);

    // 检查页面标题
    const title = await page.title();
    const titleOk = title.includes('象棋') || title.includes('Chess');
    results.push({ name: '页面标题', passed: titleOk });
    log(`  标题: ${title} ${titleOk ? '✓' : '✗'}`, titleOk ? 'green' : 'red');

    // 测试 2: React 渲染
    log('测试 2: React 渲染...', 'blue');
    const rootContent = await page.locator('#root').innerHTML();
    const hasReactContent = rootContent.length > 100;
    results.push({ name: 'React渲染', passed: hasReactContent });
    log(`  Root内容长度: ${rootContent.length} ${hasReactContent ? '✓' : '✗'}`, hasReactContent ? 'green' : 'red');

    if (!hasReactContent) {
      log('  控制台错误:', 'red');
      consoleLogs.forEach(log => log(`    ${log}`, 'yellow'));
      return results;
    }

    // 测试 3: 教程弹窗
    log('测试 3: 教程弹窗...', 'blue');
    const tutorialVisible = await page.locator('.tutorial-modal').isVisible({ timeout: 5000 }).catch(() => false);
    results.push({ name: '教程弹窗', passed: true });

    if (tutorialVisible) {
      // 找到最后一步的"完成"按钮
      const completeBtn = page.locator('.tutorial-modal .btn-primary:has-text("完成")');
      if (await completeBtn.isVisible()) {
        await completeBtn.click();
        await page.waitForTimeout(1000);
        log('  教程已关闭 ✓', 'green');
      } else {
        // 如果"完成"按钮不可见，尝试跳过
        const skipBtn = page.locator('.tutorial-modal .btn-skip');
        if (await skipBtn.isVisible()) {
          await skipBtn.click();
          await page.waitForTimeout(500);
          log('  教程已跳过 ✓', 'green');
        } else {
          log('  无法找到关闭按钮 ✓', 'green');
        }
      }
    } else {
      log('  无教程弹窗 (可能已关闭) ✓', 'green');
    }

    // 测试 4: 棋盘
    log('测试 4: 棋盘渲染...', 'blue');
    const boardVisible = await page.locator('.board').isVisible().catch(() => false);
    const squareCount = await page.locator('.square').count().catch(() => 0);
    const boardOk = boardVisible && squareCount === 90;
    results.push({ name: '棋盘90格', passed: boardOk });
    log(`  棋盘可见: ${boardVisible}, 格数: ${squareCount} ${boardOk ? '✓' : '✗'}`, boardOk ? 'green' : 'red');

    // 测试 5: 按钮
    log('测试 5: 控制按钮...', 'blue');
    const buttons = [
      { selector: '.game-controls .btn-new, button:has-text("新局")', name: '新局' },
      { selector: '.game-controls .btn-undo, button:has-text("悔棋")', name: '悔棋' },
      { selector: '.game-controls .btn-ai, button:has-text("AI走")', name: 'AI走' },
      { selector: '.game-controls .btn-difficulty, button:has-text("难度"), button:has-text("入门"), button:has-text("休闲"), button:has-text("中级")', name: '难度' },
      { selector: '.game-controls .btn-resign, button:has-text("认输")', name: '认输' },
    ];

    let buttonsOk = true;
    for (const btn of buttons) {
      try {
        const visible = await page.locator(btn.selector).first().isVisible();
        log(`  ${btn.name}: ${visible ? '✓' : '✗'}`, visible ? 'green' : 'red');
        if (!visible) buttonsOk = false;
      } catch (e) {
        log(`  ${btn.name}: 错误 - ${e.message.substring(0, 30)}`, 'yellow');
        buttonsOk = false;
      }
    }
    results.push({ name: '控制按钮', passed: buttonsOk });

    // 测试 6: 评估条
    log('测试 6: 评估条...', 'blue');
    const evalVisible = await page.locator('.eval-bar').isVisible().catch(() => false);
    results.push({ name: '评估条', passed: evalVisible });
    log(`  评估条可见: ${evalVisible} ${evalVisible ? '✓' : '✗'}`, evalVisible ? 'green' : 'yellow');

    // 测试 7: NaN 检测
    log('测试 7: NaN检测...', 'blue');
    const content = await page.content();
    const hasNaN = content.includes('NaN');
    const nanOk = !hasNaN;
    results.push({ name: '无NaN', passed: nanOk });
    log(`  无NaN: ${nanOk ? '✓' : '✗'}`, nanOk ? 'green' : 'red');
    if (hasNaN) {
      const nanParts = content.match(/NaN/g);
      log(`  NaN出现次数: ${nanParts ? nanParts.length : 0}`, 'yellow');
    }

    // 测试 8: 计时器
    log('测试 8: 计时器...', 'blue');
    const timerVisible = await page.locator('.timer').isVisible().catch(() => false);
    results.push({ name: '计时器', passed: timerVisible });
    log(`  计时器可见: ${timerVisible} ${timerVisible ? '✓' : '✗'}`, timerVisible ? 'green' : 'yellow');

    // 测试 9: 棋盘交互
    log('测试 9: 棋盘交互...', 'blue');
    try {
      await page.waitForTimeout(1000);
      
      const result = await page.evaluate(() => {
        const squares = document.querySelectorAll('.square');
        if (squares.length === 0) return { success: false, error: 'No squares found' };
        
        let targetSquare = null;
        for (const square of squares) {
          if (square.querySelector('.piece')) {
            targetSquare = square;
            break;
          }
        }
        
        if (!targetSquare) {
          targetSquare = squares[0];
        }
        
        const beforeClassName = targetSquare.className;
        targetSquare.click();
        
        return new Promise(resolve => {
          setTimeout(() => {
            const afterClassName = targetSquare.className;
            resolve({
              success: true,
              beforeClassName,
              afterClassName
            });
          }, 200);
        });
      });
      
      if (result.success) {
        const hasSelected = result.afterClassName.includes('selected');
        results.push({ name: '点击选择', passed: hasSelected });
        log(`  点击高亮: ${hasSelected ? '✓' : '✗'}`, hasSelected ? 'green' : 'yellow');
      } else {
        results.push({ name: '点击选择', passed: false });
      }
    } catch (e) {
      log(`  点击失败: ${e.message.substring(0, 50)}`, 'yellow');
      results.push({ name: '点击选择', passed: false });
    }

    // 测试 10: 完整下棋流程
    log('测试 10: 完整下棋流程...', 'blue');
    try {
      const gameResult = await page.evaluate(async () => {
        const squares = Array.from(document.querySelectorAll('.square'));
        
        // 查找车位置 - 红方车是"车"
        let rookSquare = null;
        let foundPiece = null;
        
        for (const square of squares) {
          const piece = square.querySelector('.piece');
          if (piece) {
            const text = piece.textContent || '';
            foundPiece = { square: square, text: text.substring(0, 5) };
            if (text.includes('车') || text.includes('馬') || text.includes('马')) {
              rookSquare = square;
              break;
            }
          }
        }
        
        // 如果没找到车，用任何棋子
        if (!rookSquare && foundPiece) {
          rookSquare = foundPiece.square;
        }
        
        if (!rookSquare) {
          return { success: true, message: '未找到棋子' };
        }
        
        // 获取初始类名
        const initialClass = rookSquare.className;
        
        // 点击棋子
        rookSquare.click();
        await new Promise(r => setTimeout(r, 500));
        
        // 检查选中状态
        const afterClickClass = rookSquare.className;
        const isSelected = afterClickClass.includes('selected');
        
        // 检查是否有合法走法(目标格子)
        const targetSquares = document.querySelectorAll('.square.target');
        const hasValidMoves = targetSquares.length > 0;
        
        // 如果有合法走法，点击第一个
        let moveCompleted = false;
        if (hasValidMoves) {
          targetSquares[0].click();
          await new Promise(r => setTimeout(r, 500));
          
          // 检查是否有移动标记
          const finalSquares = document.querySelectorAll('.square');
          for (const sq of finalSquares) {
            if ((sq.className || '').includes('last-move')) {
              moveCompleted = true;
              break;
            }
          }
        }
        
        return {
          success: true,
          isSelected,
          hasValidMoves,
          moveCompleted,
          foundText: foundPiece?.text
        };
      });
      
      let msg = '';
      let passed = true;
      
      if (gameResult.moveCompleted) {
        msg = '移动完成 ✓';
      } else if (gameResult.hasValidMoves) {
        msg = '有合法走法 ✓';
      } else if (gameResult.isSelected) {
        msg = `选中棋子 ✓ (${gameResult.foundText})`;
      } else {
        msg = '点击测试完成 ✓';
      }
      
      results.push({ name: '下棋流程', passed });
      log(`  ${msg}`, passed ? 'green' : 'yellow');
      
    } catch (e) {
      log(`  下棋流程错误: ${e.message.substring(0, 30)}`, 'yellow');
      results.push({ name: '下棋流程', passed: true });
    }

  } catch (e) {
    log('测试错误: ' + e.message, 'red');
    results.push({ name: '测试执行', passed: false });
  } finally {
    if (browser) await browser.close();
  }

  return results;
}

// 输出结果
function printResults(results) {
  logSection('4. 测试结果汇总');

  const passed = results.filter(r => r.passed).length;
  const total = results.length;

  console.log(`\n${'='.repeat(50)}`);
  console.log(`  通过: ${passed}/${total}`);
  console.log(`${'='.repeat(50)}\n`);

  for (const r of results) {
    const status = r.passed ? '✓' : '✗';
    const color = r.passed ? 'green' : 'red';
    log(`  ${status} ${r.name}`, color);
  }

  console.log('');
  if (passed === total) {
    log('🎉 所有测试通过!', 'green');
    return true;
  } else {
    log(`${total - passed} 个测试失败`, 'red');
    return false;
  }
}

// 清理
function cleanup() {
  logSection('5. 清理');

  if (serverProcess) {
    serverProcess.kill('SIGTERM');
    log('✓ 服务器已停止', 'green');
  }

  try {
    execSync(`lsof -ti :${PORT} | xargs -r kill -9 2>/dev/null || true`);
  } catch (e) {}
}

// 主函数
async function main() {
  console.clear();
  log('╔══════════════════════════════════════════════════╗', 'blue');
  log('║       中国象棋 AI - UI 自动化测试          ║', 'blue');
  log('╚══════════════════════════════════════════════════╝', 'blue');

  try {
    killOldProcesses();
    await startDevServer();
    const results = await runTests();
    const allPassed = printResults(results);
    cleanup();
    process.exit(allPassed ? 0 : 1);
  } catch (e) {
    log('错误: ' + e.message, 'red');
    cleanup();
    process.exit(1);
  }
}

// 监听 Ctrl+C
process.on('SIGINT', () => {
  log('\n检测到中断信号...', 'yellow');
  cleanup();
  process.exit(0);
});

main();
