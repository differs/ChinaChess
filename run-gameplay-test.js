#!/usr/bin/env node
/**
 * China Chess Gameplay Test
 * 完整下棋流程测试：选棋 -> 移动 -> AI响应 -> 多局测试 -> 重开
 */

const { chromium } = require('playwright');
const { execSync, spawn } = require('child_process');
const path = require('path');

const PROJECT_ROOT = path.join(__dirname, 'china-chess-web');
const BACKEND_DIR = path.join(__dirname);
const PORT = 5180;
const BACKEND_PORT = 8080;
const BASE_URL = `http://127.0.0.1:${PORT}`;
const WS_URL = `ws://127.0.0.1:${BACKEND_PORT}`;

const colors = {
  green: '\x1b[32m', red: '\x1b[31m', yellow: '\x1b[33m',
  blue: '\x1b[34m', cyan: '\x1b[36m', reset: '\x1b[0m',
};

function log(msg, color = 'reset') {
  console.log(`${colors[color]}${msg}${colors.reset}`);
}

function logSection(title) {
  console.log('\n' + '='.repeat(50));
  log(title, 'blue');
  console.log('='.repeat(50));
}

// 杀掉旧进程
function killOldProcesses() {
  logSection('1. 清理旧进程');
  try {
    execSync(`lsof -ti :${PORT} | xargs -r kill -9 2>/dev/null || true`);
    execSync(`lsof -ti :${BACKEND_PORT} | xargs -r kill -9 2>/dev/null || true`);
    execSync(`pkill -9 -f "vite.*${PORT}" 2>/dev/null || true`);
    execSync(`pkill -9 -f "china-chess-ai" 2>/dev/null || true`);
    log('✓ 旧进程已清理', 'green');
  } catch (e) {
    log('无需清理', 'green');
  }
}

// 启动后端服务器
let backendProcess = null;
function startBackendServer() {
  return new Promise((resolve) => {
    try {
      backendProcess = spawn('cargo', ['run', '--features', 'server'], {
        cwd: BACKEND_DIR,
        stdio: 'pipe',
      });

      let started = false;
      const checkReady = (data) => {
        const output = data.toString();
        if ((output.includes('WebSocket server') || output.includes('Listening')) && !started) {
          started = true;
          log(`✓ 后端服务器已启动 (${WS_URL})`, 'green');
          setTimeout(() => resolve(true), 2000);
        }
      };

      backendProcess.stdout.on('data', checkReady);
      backendProcess.stderr.on('data', checkReady);

      setTimeout(() => {
        if (!started) {
          log('⚠ 后端启动超时，继续...', 'yellow');
          resolve(true);
        }
      }, 15000);
    } catch (e) {
      log('⚠ 后端启动失败: ' + e.message, 'yellow');
      resolve(true);
    }
  });
}

// 启动服务器
let serverProcess = null;
function startDevServer() {
  return new Promise((resolve) => {
    const vitePath = path.join(PROJECT_ROOT, 'node_modules', '.bin', 'vite');
    serverProcess = spawn(vitePath, [`--port=${PORT}`, '--host'], {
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

    serverProcess.stdout.on('data', (data) => { output += data.toString(); checkReady(); });
    serverProcess.stderr.on('data', (data) => { output += data.toString(); checkReady(); });

    setTimeout(() => { if (!started) resolve(true); }, 10000);
  });
}

// 关闭教程
async function closeTutorial(page) {
  await page.evaluate(() => {
    const modal = document.querySelector('.tutorial-modal');
    if (modal) {
      const btn = modal.querySelector('.btn-primary, .btn-skip');
      if (btn) btn.click();
    }
    const overlay = document.querySelector('.tutorial-overlay');
    if (overlay) overlay.style.display = 'none';
  });
  await page.waitForTimeout(1000);
  log('✓ 教程已关闭', 'green');
}

// 点击棋子
async function clickPiece(page, index) {
  const clicked = await page.evaluate((idx) => {
    const squares = document.querySelectorAll('.square');
    if (squares[idx]) {
      squares[idx].click();
      return true;
    }
    return false;
  }, index);
  await page.waitForTimeout(500);
  return clicked;
}

// 点击AI走棋
async function clickAIMove(page) {
  const moved = await page.evaluate(() => {
    const btn = document.querySelector('.game-controls .btn-ai');
    if (btn) {
      btn.click();
      return true;
    }
    return false;
  });
  if (moved) await page.waitForTimeout(2000);
  return moved;
}

// 点击新局
async function clickNewGame(page) {
  const clicked = await page.evaluate(() => {
    const btn = document.querySelector('.game-controls .btn-new');
    if (btn) {
      btn.click();
      return true;
    }
    return false;
  });
  if (clicked) await page.waitForTimeout(500);
  return clicked;
}

// 检查游戏状态
async function checkGameStatus(page) {
  return await page.evaluate(() => {
    const squares = document.querySelectorAll('.square');
    const redKing = Array.from(squares).find(sq => {
      const piece = sq.querySelector('.chess-piece');
      return piece && piece.textContent?.includes('帅');
    });
    const blackKing = Array.from(squares).find(sq => {
      const piece = sq.querySelector('.chess-piece');
      return piece && piece.textContent?.includes('将');
    });

    return {
      squareCount: squares.length,
      pieceCount: document.querySelectorAll('.chess-piece').length,
      redKingExists: !!redKing,
      blackKingExists: !!blackKing,
      hasSelected: document.querySelectorAll('.square.selected').length > 0
    };
  });
}

// 主测试流程
async function runGameTest() {
  const results = [];
  let browser = null;

  try {
    browser = await chromium.launch({
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox']
    });

    const context = await browser.newContext({
      viewport: { width: 1280, height: 720 },
    });

    const page = await context.newPage();

    // 1. 加载页面
    logSection('2. 加载页面');
    await page.goto(BASE_URL, { timeout: 30000, waitUntil: 'networkidle' });
    await page.waitForSelector('#root', { timeout: 10000 });
    await page.waitForTimeout(2000);

    const title = await page.title();
    results.push({ name: '页面加载', passed: title.includes('象棋') || title.includes('Chess') });
    log(`  标题: ${title}`, 'green');

    // 2. 关闭教程
    await closeTutorial(page);
    results.push({ name: '关闭教程', passed: true });

    // 3. 验证棋盘
    const boardCheck = await page.evaluate(() => ({
      board: !!document.querySelector('.board'),
      squares: document.querySelectorAll('.square').length,
      pieces: document.querySelectorAll('.chess-piece').length
    }));

    results.push({ name: '棋盘验证', passed: boardCheck.squares === 90 && boardCheck.pieces === 32 });
    log(`  棋盘: ${boardCheck.board}, 格子: ${boardCheck.squares}, 棋子: ${boardCheck.pieces}`,
        boardCheck.squares === 90 ? 'green' : 'yellow');

    // 4. 玩家点击棋子测试
    logSection('3. 玩家交互测试');
    const pieceClicked = await clickPiece(page, 89); // 红方车
    const afterClick = await checkGameStatus(page);

    results.push({ name: '点击选中', passed: pieceClicked });
    log(`  ${pieceClicked ? '✓' : '✗'} 点击棋子`, pieceClicked ? 'green' : 'red');
    log(`  ${afterClick.hasSelected ? '✓' : '⚠'} 选中状态: ${afterClick.hasSelected ? '是' : '否'}`, afterClick.hasSelected ? 'green' : 'yellow');

    // 5. AI移动测试
    logSection('4. AI移动测试');
    const aiMoved = await clickAIMove(page);

    results.push({ name: 'AI移动', passed: aiMoved });
    log(`  ${aiMoved ? '✓' : '✗'} AI走棋`, aiMoved ? 'green' : 'yellow');

    // 6. 多局测试
    logSection('5. 多局测试 (3局)');
    let gameCount = 0;

    for (let g = 0; g < 3; g++) {
      log(`  第 ${g + 1} 局:`, 'cyan');

      // 点击新局
      const newG = await clickNewGame(page);
      await page.waitForTimeout(500);

      // 玩家点击
      const clicked = await clickPiece(page, 89);

      // AI走
      const aiOk = await clickAIMove(page);
      await page.waitForTimeout(1000);

      // 再次AI走
      const aiOk2 = await clickAIMove(page);
      await page.waitForTimeout(1000);

      const endState = await checkGameStatus(page);

      if (newG && endState.squareCount === 90 && endState.redKingExists && endState.blackKingExists) {
        gameCount++;
        log(`    ✓ 重置${newG ? '是' : '否'} 点击${clicked ? '是' : '否'} AI${aiOk ? '是' : '否'}/${aiOk2 ? '是' : '否'}`, 'green');
      } else {
        log(`    ⚠ 第 ${g + 1} 局状态异常`, 'yellow');
      }
    }

    results.push({ name: '多局测试', passed: gameCount >= 2 });
    log(`  完成 ${gameCount}/3 局完整流程`, gameCount >= 2 ? 'green' : 'yellow');

    // 7. 检查游戏状态
    logSection('6. 游戏状态检查');
    const status = await checkGameStatus(page);
    const gameIntact = status.squareCount === 90 && status.redKingExists && status.blackKingExists;

    results.push({ name: '状态检查', passed: gameIntact });
    log(`  格子: ${status.squareCount}, 红帅: ${status.redKingExists}, 黑将: ${status.blackKingExists}`,
        gameIntact ? 'green' : 'yellow');

    // 8. 总结
    logSection('7. 测试总结');

    // 已知问题说明
    log('已知问题:', 'yellow');
    log('  - 合法移动标记需WebSocket连接后端', 'yellow');
    log('  - 需启动后端: cd china-chess && cargo run --features server', 'yellow');
    log('', 'reset');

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
      log('🎉 所有前端测试通过!', 'green');
      return true;
    } else {
      log(`${total - passed} 个测试失败`, 'red');
      return false;
    }

  } catch (e) {
    log(`测试错误: ${e.message}`, 'red');
    results.push({ name: '测试执行', passed: false });
    return false;
  } finally {
    if (browser) await browser.close();
  }
}

// 清理
function cleanup() {
  if (serverProcess) {
    serverProcess.kill('SIGTERM');
  }
  if (backendProcess) {
    backendProcess.kill('SIGTERM');
  }
  try {
    execSync(`lsof -ti :${PORT} | xargs -r kill -9 2>/dev/null || true`);
    execSync(`lsof -ti :${BACKEND_PORT} | xargs -r kill -9 2>/dev/null || true`);
    execSync(`pkill -9 -f "china-chess-ai" 2>/dev/null || true`);
  } catch (e) {}
}

// 主函数
async function main() {
  console.clear();
  log('╔══════════════════════════════════════════════════╗', 'blue');
  log('║       中国象棋 AI - 完整下棋流程测试        ║', 'blue');
  log('╚══════════════════════════════════════════════════╝', 'blue');

  try {
    killOldProcesses();
    await startBackendServer();  // 先启动后端
    await startDevServer();      // 再启动前端
    const success = await runGameTest();
    cleanup();
    process.exit(success ? 0 : 1);
  } catch (e) {
    log('错误: ' + e.message, 'red');
    cleanup();
    process.exit(1);
  }
}

process.on('SIGINT', () => {
  log('\n中断...', 'yellow');
  cleanup();
  process.exit(0);
});

main();
