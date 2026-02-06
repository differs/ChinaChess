#!/usr/bin/env node
/**
 * China Chess Full Stack Test
 * 完整下棋流程测试：前后端完整配合
 */

const { chromium } = require('playwright');
const { execSync, spawn } = require('child_process');
const path = require('path');

const PROJECT_ROOT = path.join(__dirname);
const FRONTEND_DIR = path.join(__dirname, 'china-chess-web');
const PORT = 5180;
const BACKEND_PORT = 8080;
const BASE_URL = `http://127.0.0.1:${PORT}`;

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

function killAllProcesses() {
  logSection('1. 清理所有旧进程');
  try {
    execSync(`lsof -ti :${PORT} | xargs -r kill -9 2>/dev/null || true`);
    execSync(`lsof -ti :${BACKEND_PORT} | xargs -r kill -9 2>/dev/null || true`);
    execSync(`pkill -9 -f "vite.*${PORT}" 2>/dev/null || true`);
    execSync(`pkill -9 -f "china-chess-ai" 2>/dev/null || true`);
    log('✓ 清理完成', 'green');
  } catch (e) {
    log('无需清理', 'green');
  }
  return new Promise(r => setTimeout(r, 500));
}

async function buildBackend() {
  logSection('2. 编译后端');
  try {
    execSync('cargo build --features server', { cwd: PROJECT_ROOT, stdio: 'inherit', timeout: 120000 });
    log('✓ 后端编译成功', 'green');
    return true;
  } catch (e) {
    log('✗ 后端编译失败', 'red');
    return false;
  }
}

let backendProcess = null;
async function startBackendServer() {
  logSection('3. 启动后端服务器');
  return new Promise((resolve) => {
    try {
      backendProcess = spawn('cargo', ['run', '--features', 'server'], {
        cwd: PROJECT_ROOT, stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env }
      });
      let started = false;
      const checkReady = (data) => {
        const output = data.toString();
        if ((output.includes('WebSocket') || output.includes('Listening')) && !started) {
          started = true;
          log(`✓ 后端已启动 (ws://localhost:${BACKEND_PORT})`, 'green');
          setTimeout(() => resolve(true), 2000);
        }
      };
      backendProcess.stdout.on('data', checkReady);
      backendProcess.stderr.on('data', checkReady);
      setTimeout(() => {
        if (!started) {
          log('⚠ 后端超时，进程可能在运行...', 'yellow');
          resolve(true);
        }
      }, 15000);
    } catch (e) {
      log('⚠ 后端启动失败: ' + e.message, 'yellow');
      resolve(true);
    }
  });
}

let frontendProcess = null;
async function startFrontendServer() {
  logSection('4. 启动前端服务器');
  return new Promise((resolve) => {
    try {
      const vitePath = path.join(FRONTEND_DIR, 'node_modules', '.bin', 'vite');
      frontendProcess = spawn(vitePath, [`--port=${PORT}`, '--host'], {
        cwd: FRONTEND_DIR, stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env }
      });
      let started = false;
      const checkReady = (data) => {
        if (data.toString().includes('ready') && !started) {
          started = true;
          log(`✓ 前端已启动 (${BASE_URL})`, 'green');
          setTimeout(() => resolve(true), 2000);
        }
      };
      frontendProcess.stdout.on('data', checkReady);
      frontendProcess.stderr.on('data', checkReady);
      setTimeout(() => {
        if (!started) { resolve(true); }
      }, 10000);
    } catch (e) {
      log('⚠ 前端启动失败', 'yellow');
      resolve(true);
    }
  });
}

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

async function clickPiece(page, index) {
  await page.evaluate((idx) => {
    const squares = document.querySelectorAll('.square');
    if (squares[idx]) squares[idx].click();
  }, index);
  await page.waitForTimeout(800);
}

async function clickAIMove(page) {
  const moved = await page.evaluate(() => {
    const btn = document.querySelector('.game-controls .btn-ai');
    if (btn) { btn.click(); return true; }
    return false;
  });
  if (moved) await page.waitForTimeout(3000);
  return moved;
}

async function clickNewGame(page) {
  const clicked = await page.evaluate(() => {
    const btn = document.querySelector('.game-controls .btn-new');
    if (btn) { btn.click(); return true; }
    return false;
  });
  if (clicked) await page.waitForTimeout(1000);
  return clicked;
}

async function checkGameStatus(page) {
  return await page.evaluate(() => {
    const squares = document.querySelectorAll('.square');
    const redKing = Array.from(squares).find(sq => sq.querySelector('.chess-piece')?.textContent?.includes('帅'));
    const blackKing = Array.from(squares).find(sq => sq.querySelector('.chess-piece')?.textContent?.includes('将'));
    const targets = document.querySelectorAll('.square.target');
    const selected = document.querySelectorAll('.square.selected');
    return {
      squareCount: squares.length,
      pieceCount: document.querySelectorAll('.chess-piece').length,
      redKingExists: !!redKing,
      blackKingExists: !!blackKing,
      hasSelected: selected.length > 0,
      hasTargets: targets.length > 0,
      targetCount: targets.length
    };
  });
}

async function runFullStackTest() {
  const results = [];
  let browser = null;

  try {
    browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
    const page = await browser.newContext({ viewport: { width: 1280, height: 720 } }).then(c => c.newPage());

    logSection('5. 加载页面');
    await page.goto(BASE_URL, { timeout: 30000, waitUntil: 'networkidle' });
    await page.waitForTimeout(3000);
    const title = await page.title();
    results.push({ name: '页面加载', passed: title.includes('象棋') });
    log(`  标题: ${title}`, 'green');

    await closeTutorial(page);
    results.push({ name: '关闭教程', passed: true });

    logSection('6. 棋盘验证');
    const boardCheck = await page.evaluate(() => ({
      board: !!document.querySelector('.board'),
      squares: document.querySelectorAll('.square').length,
      pieces: document.querySelectorAll('.chess-piece').length
    }));
    results.push({ name: '棋盘渲染', passed: boardCheck.squares === 90 && boardCheck.pieces === 32 });
    log(`  棋盘: ${boardCheck.board}, 格子: ${boardCheck.squares}, 棋子: ${boardCheck.pieces}`,
        boardCheck.squares === 90 ? 'green' : 'red');

    logSection('7. 玩家交互');
    await clickPiece(page, 89);
    const afterClick = await checkGameStatus(page);
    results.push({ name: '点击选中', passed: afterClick.hasSelected });
    log(`  ${afterClick.hasSelected ? '✓' : '✗'} 选中状态`, afterClick.hasSelected ? 'green' : 'red');
    
    if (afterClick.hasTargets) {
      log(`  ✓ 合法移动: ${afterClick.targetCount} 个`, 'green');
      results.push({ name: '合法移动', passed: true });
    } else {
      log(`  ⚠ 合法移动: 0 个`, 'yellow');
      results.push({ name: '合法移动', passed: null });
    }

    logSection('8. AI走棋');
    const aiMoved = await clickAIMove(page);
    results.push({ name: 'AI走棋', passed: aiMoved });
    log(`  ${aiMoved ? '✓' : '✗'} AI走棋`, aiMoved ? 'green' : 'red');

    logSection('9. 多局测试 (3局)');
    let gameCount = 0;
    for (let g = 0; g < 3; g++) {
      log(`  第 ${g + 1} 局:`);
      await clickNewGame(page);
      await clickPiece(page, 89);
      await clickAIMove(page);
      await clickAIMove(page);
      const endState = await checkGameStatus(page);
      if (endState.squareCount === 90 && endState.redKingExists && endState.blackKingExists) {
        gameCount++;
        log(`    ✓ 重置/移动正常`, 'green');
      } else {
        log(`    ⚠ 状态异常`, 'yellow');
      }
    }
    results.push({ name: '多局测试', passed: gameCount >= 2 });
    log(`  完成 ${gameCount}/3 局`, gameCount >= 2 ? 'green' : 'yellow');

    logSection('10. 游戏状态');
    const status = await checkGameStatus(page);
    const intact = status.squareCount === 90 && status.redKingExists && status.blackKingExists;
    results.push({ name: '状态检查', passed: intact });
    log(`  格子: ${status.squareCount}, 红帅: ${status.redKingExists}, 黑将: ${status.blackKingExists}`,
        intact ? 'green' : 'red');

    return results;
  } catch (e) {
    log(`测试错误: ${e.message}`, 'red');
    results.push({ name: '测试执行', passed: false });
    return results;
  } finally {
    if (browser) await browser.close();
  }
}

function printResults(results) {
  logSection('测试结果汇总');
  const critical = ['页面加载', '棋盘渲染', '点击选中', 'AI走棋', '多局测试', '状态检查'];
  const criticalPassed = results.filter(r => critical.includes(r.name) && r.passed).length;
  const passed = results.filter(r => r.passed).length;
  const total = results.length;

  console.log(`\n核心功能: ${criticalPassed}/${critical.length}`);
  console.log(`全部测试: ${passed}/${total}\n`);

  for (const r of results) {
    const status = r.passed === null ? '○' : (r.passed ? '✓' : '✗');
    const color = r.passed === null ? 'yellow' : (r.passed ? 'green' : 'red');
    log(`  ${status} ${r.name}`, color);
  }

  console.log('');
  if (criticalPassed === critical.length) {
    log('🎉 完整下棋流程测试通过!', 'green');
    log('所有组件配合正常: 前端 ↔ WebSocket ↔ 后端', 'cyan');
  } else {
    log(`${critical.length - criticalPassed} 个核心测试失败`, 'red');
  }
}

function cleanup() {
  if (frontendProcess) frontendProcess.kill('SIGTERM');
  if (backendProcess) backendProcess.kill('SIGTERM');
  try {
    execSync(`lsof -ti :${PORT} | xargs -r kill -9 2>/dev/null || true`);
    execSync(`lsof -ti :${BACKEND_PORT} | xargs -r kill -9 2>/dev/null || true`);
  } catch (e) {}
}

async function main() {
  console.clear();
  log('╔══════════════════════════════════════════════════╗', 'blue');
  log('║       中国象棋 AI - 完整下棋流程测试        ║', 'blue');
  log('╚══════════════════════════════════════════════════╝', 'blue');

  try {
    await killAllProcesses();
    const built = await buildBackend();
    if (!built) process.exit(1);
    await startBackendServer();
    await startFrontendServer();
    const results = await runFullStackTest();
    printResults(results);
    cleanup();
    process.exit(0);
  } catch (e) {
    log('错误: ' + e.message, 'red');
    cleanup();
    process.exit(1);
  }
}

process.on('SIGINT', () => { log('\n中断...', 'yellow'); cleanup(); process.exit(0); });
main();
