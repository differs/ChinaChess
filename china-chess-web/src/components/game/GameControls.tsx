import React, { useCallback, useState } from 'react';
import { useGameStore, useAIStore, useUIStore } from '../../stores';
import { useGameActions, useSound } from '../../hooks';
import { cn } from '../../utils/helpers';
import './GameControls.css';

interface GameControlsProps {
  onNewGame?: () => void;
}

export const GameControls: React.FC<GameControlsProps> = ({ onNewGame }) => {
  const { difficulty, setDifficulty } = useAIStore();
  const { showToast } = useUIStore();
  const { undoMove, resign, offerDraw, requestAIMove, createGame } = useGameActions();
  const { playClick } = useSound();
  const [showDifficultyMenu, setShowDifficultyMenu] = useState(false);

  const difficulties = [
    { value: 'beginner', label: '入门', description: '适合初学者' },
    { value: 'casual', label: '休闲', description: '简单AI' },
    { value: 'intermediate', label: '中级', description: '中等难度' },
    { value: 'advanced', label: '高级', description: '挑战性强' },
    { value: 'expert', label: '专家', description: '大师水平' },
  ];

  const handleDifficultyChange = useCallback(
    (level: string) => {
      playClick();
      setDifficulty(level);
      setShowDifficultyMenu(false);
      showToast({
        type: 'info',
        message: `已切换至${difficulties.find((d) => d.value === level)?.label}难度`,
      });
    },
    [setDifficulty, showToast, playClick]
  );

  const handleUndo = useCallback(() => {
    playClick();
    undoMove(1);
  }, [undoMove, playClick]);

  const handleResign = useCallback(() => {
    playClick();
    if (window.confirm('确定要认输吗？')) {
      resign();
    }
  }, [resign, playClick]);

  const handleOfferDraw = useCallback(() => {
    playClick();
    offerDraw();
  }, [offerDraw, playClick]);

  const handleNewGame = useCallback(() => {
    playClick();
    createGame();
    onNewGame?.();
  }, [createGame, onNewGame, playClick]);

  const handleAIMove = useCallback(() => {
    playClick();
    requestAIMove();
  }, [requestAIMove, playClick]);

  return (
    <div className="game-controls">
      {/* 主要操作按钮 */}
      <div className="controls-group">
        <button className="control-btn btn-new" onClick={handleNewGame}>
          <span className="btn-icon">🎮</span>
          <span className="btn-text">新局</span>
        </button>

        <button className="control-btn btn-undo" onClick={handleUndo}>
          <span className="btn-icon">↩️</span>
          <span className="btn-text">悔棋</span>
        </button>

        <button className="control-btn btn-ai" onClick={handleAIMove}>
          <span className="btn-icon">🤖</span>
          <span className="btn-text">AI走</span>
        </button>
      </div>

      {/* 难度选择 */}
      <div className="controls-group">
        <div className="difficulty-selector">
          <button
            className="control-btn btn-difficulty"
            onClick={() => setShowDifficultyMenu(!showDifficultyMenu)}
          >
            <span className="btn-icon">⚙️</span>
            <span className="btn-text">
              {difficulties.find((d) => d.value === difficulty)?.label || '难度'}
            </span>
          </button>

          {showDifficultyMenu && (
            <div className="difficulty-menu">
              {difficulties.map((level) => (
                <button
                  key={level.value}
                  className={cn(
                    'difficulty-option',
                    difficulty === level.value && 'active'
                  )}
                  onClick={() => handleDifficultyChange(level.value)}
                >
                  <span className="option-label">{level.label}</span>
                  <span className="option-desc">{level.description}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* 游戏结束按钮 */}
      <div className="controls-group">
        <button className="control-btn btn-draw" onClick={handleOfferDraw}>
          <span className="btn-icon">🤝</span>
          <span className="btn-text">求和</span>
        </button>

        <button className="control-btn btn-resign" onClick={handleResign}>
          <span className="btn-icon">🚩</span>
          <span className="btn-text">认输</span>
        </button>
      </div>
    </div>
  );
};
