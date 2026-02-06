import { useState, useCallback, useEffect } from 'react';
import { Board } from './components/chess';
import { GameControls } from './components/game/GameControls';
import { Timer } from './components/game/Timer';
import { EvalBar } from './components/analysis/EvalBar';
import { MoveHistory } from './components/analysis/MoveHistory';
import { Tutorial } from './components/tutorial';
import { useGameStore, useUIStore } from './stores';
import { useWebSocket, useGameActions } from './hooks';
import './styles/globals.css';

type ViewMode = 'game' | 'analysis' | 'puzzle';

function GamePage() {
  const { fen, sideToMove, inCheck, gameStatus, boardSize, resetGame } = useGameStore();
  const { theme, toggleTheme } = useUIStore();
  const { connect, disconnect } = useWebSocket();
  const { createGame, makeMove } = useGameActions();

  const [currentBoardSize, setBoardSize] = useState(540);

  useEffect(() => {
    connect();
    return () => disconnect();
  }, [connect, disconnect]);

  const handleBoardSizeChange = useCallback((size: number) => {
    setBoardSize(size);
  }, []);

  const handleMove = useCallback((from: string, to: string) => {
    makeMove(from, to);
  }, [makeMove]);

  const resultMessage = gameStatus !== 'playing' ? getGameResultMessage(gameStatus, fen) : null;

  return (
    <div className={`min-h-screen bg-gray-100 dark:bg-gray-900 transition-colors ${theme}`}>
      <header className="flex justify-between items-center p-4 bg-white dark:bg-gray-800 shadow">
        <h1 className="text-2xl font-bold text-gray-800 dark:text-white">
          🎋 中国象棋AI
        </h1>
        <div className="flex items-center gap-4">
          <div className="text-sm text-gray-500">AI 对弈</div>
          <button
            onClick={toggleTheme}
            className="px-4 py-2 bg-gray-200 dark:bg-gray-700 rounded-lg hover:opacity-80 transition"
            title={theme === 'light' ? '切换到深色模式' : '切换到浅色模式'}
          >
            {theme === 'light' ? '🌙' : '☀️'}
          </button>
        </div>
      </header>

      <main className="flex flex-wrap gap-4 justify-center p-4">
        <div className="w-72 bg-white dark:bg-gray-800 rounded-lg shadow p-4 space-y-4">
          <Timer />
          <div className="p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
            <div className="flex justify-between items-center mb-2">
              <span className="text-sm text-gray-500">当前局面</span>
              {inCheck && (
                <span className="text-red-500 font-bold animate-pulse">将军!</span>
              )}
            </div>
            <div className="flex items-center gap-2">
              <span
                className={`text-lg ${sideToMove === 'red' ? 'text-red-600' : 'text-black dark:text-white'}`}
              >
                {sideToMove === 'red' ? '🔴 红方走棋' : '⚫ 黑方走棋'}
              </span>
            </div>
          </div>
          <EvalBar />
          <GameControls />
        </div>

        <div className="flex flex-col items-center gap-4">
          <Board
            flipped={false}
            boardSize={currentBoardSize}
            onMove={handleMove}
          />
          <div className="flex items-center gap-4 bg-white dark:bg-gray-800 px-4 py-2 rounded-lg shadow">
            <span className="text-sm text-gray-500">棋盘大小:</span>
            <input
              type="range"
              min="360"
              max="720"
              step="30"
              value={currentBoardSize}
              onChange={(e) => handleBoardSizeChange(Number(e.target.value))}
              className="w-32"
            />
            <span className="text-sm font-mono w-12">{currentBoardSize}px</span>
          </div>
        </div>

        <div className="w-72 bg-white dark:bg-gray-800 rounded-lg shadow p-4">
          <MoveHistory />
        </div>
      </main>

      {gameStatus !== 'playing' && resultMessage && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-gray-800 rounded-lg p-8 text-center max-w-sm mx-4">
            <h2 className="text-2xl font-bold mb-4 text-gray-800 dark:text-white">
              游戏结束
            </h2>
            <p className="text-lg text-gray-600 dark:text-gray-300 mb-6">
              {resultMessage}
            </p>
            <button
              onClick={createGame}
              className="px-6 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition"
            >
              再来一局
            </button>
          </div>
        </div>
      )}

      <Toast />
    </div>
  );
}

function Toast() {
  const { toasts, removeToast } = useUIStore();

  return (
    <div className="fixed bottom-4 right-4 z-50 space-y-2">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={`px-4 py-2 rounded-lg shadow-lg ${
            toast.type === 'success'
              ? 'bg-green-500 text-white'
              : toast.type === 'error'
              ? 'bg-red-500 text-white'
              : toast.type === 'warning'
              ? 'bg-yellow-500 text-white'
              : 'bg-blue-500 text-white'
          }`}
        >
          <div className="flex items-center gap-2">
            <span>{toast.message}</span>
            <button
              onClick={() => removeToast(toast.id)}
              className="ml-2 opacity-70 hover:opacity-100"
            >
              ×
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}

function AnalysisPage() {
  return (
    <div className="min-h-screen bg-gray-100 dark:bg-gray-900 p-4">
      <h1 className="text-2xl font-bold text-gray-800 dark:text-white mb-4">
        局面分析
      </h1>
      <p className="text-gray-600 dark:text-gray-400">
        拖入FEN或输入局面进行分析...
      </p>
    </div>
  );
}

function PuzzlePage() {
  return (
    <div className="min-h-screen bg-gray-100 dark:bg-gray-900 p-4">
      <h1 className="text-2xl font-bold text-gray-800 dark:text-white mb-4">
        残局挑战
      </h1>
      <p className="text-gray-600 dark:text-gray-400">
        选择残局开始练习...
      </p>
    </div>
  );
}

function getGameResultMessage(status: string, fen: string): string {
  const isRedToMove = fen.split(' ')[1] === 'w';

  switch (status) {
    case 'checkmate':
      return isRedToMove ? '黑方获胜!' : '红方获胜!';
    case 'draw':
      return '和棋!';
    default:
      return '游戏结束';
  }
}

function App() {
  const [currentView, setCurrentView] = useState<ViewMode>('game');

  return (
    <div className="min-h-screen bg-gray-100 dark:bg-gray-900">
      <nav className="bg-white dark:bg-gray-800 shadow">
        <div className="flex gap-4 p-4">
          <button
            onClick={() => setCurrentView('game')}
            className={`px-4 py-2 rounded-lg transition ${
              currentView === 'game'
                ? 'bg-red-600 text-white'
                : 'bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-white'
            }`}
          >
            🎮 对弈
          </button>
          <button
            onClick={() => setCurrentView('analysis')}
            className={`px-4 py-2 rounded-lg transition ${
              currentView === 'analysis'
                ? 'bg-red-600 text-white'
                : 'bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-white'
            }`}
          >
            📊 分析
          </button>
          <button
            onClick={() => setCurrentView('puzzle')}
            className={`px-4 py-2 rounded-lg transition ${
              currentView === 'puzzle'
                ? 'bg-red-600 text-white'
                : 'bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-white'
            }`}
          >
            🧩 残局
          </button>
        </div>
      </nav>

      {currentView === 'game' && <GamePage />}
      {currentView === 'analysis' && <AnalysisPage />}
      {currentView === 'puzzle' && <PuzzlePage />}

      <Tutorial />
    </div>
  );
}

export default App;
