import { useState, useRef, useEffect } from 'react';
import { useGameStore } from '../../stores';
import './MoveHistory.css';

interface MoveHistoryProps {
  onMoveClick?: (moveIndex: number) => void;
  maxHeight?: number;
}

export function MoveHistory({ onMoveClick, maxHeight = 400 }: MoveHistoryProps) {
  const { history } = useGameStore();
  const [selectedIndex, setSelectedIndex] = useState(-1);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [history.length]);

  const handleMoveClick = (index: number) => {
    setSelectedIndex(index);
    onMoveClick?.(index);
  };

  const getQualityEmoji = (quality?: string): string => {
    const qualityLabels: Record<string, string> = {
      best: '✅',
      good: '👍',
      acceptable: '👌',
      inaccuracy: '🤔',
      mistake: '❌',
      blunder: '💥',
    };
    return quality ? qualityLabels[quality] || '' : '';
  };

  const getQualityClass = (quality?: string): string => {
    switch (quality) {
      case 'best': return 'move-quality-best';
      case 'good': return 'move-quality-good';
      case 'acceptable': return 'move-quality-acceptable';
      case 'inaccuracy': return 'move-quality-inaccuracy';
      case 'mistake': return 'move-quality-mistake';
      case 'blunder': return 'move-quality-blunder';
      default: return '';
    }
  };

  if (history.length === 0) {
    return (
      <div className="move-history empty">
        <div className="empty-icon">📜</div>
        <div className="empty-text">暂无走棋记录</div>
        <div className="empty-hint">开始对弈后显示走棋历史</div>
      </div>
    );
  }

  return (
    <div className="move-history">
      <div className="move-history-header">
        <h3>走棋记录</h3>
        <span className="move-count">共 {history.length} 步</span>
      </div>

      <div
        className="move-list"
        ref={scrollRef}
        style={{ maxHeight }}
      >
        {history.map((move, index) => {
          const moveNumber = Math.floor(index / 2) + 1;
          const isRedMove = index % 2 === 0;

          return (
            <div
              key={index}
              className={`move-item ${isRedMove ? 'red-move' : 'black-move'} ${selectedIndex === index ? 'selected' : ''} ${getQualityClass(move.quality)}`}
              onClick={() => handleMoveClick(index)}
            >
              <div className="move-number">{moveNumber}.</div>
              <div className="move-notation">{move.notation}</div>
              <div className="move-info">
                {move.quality && (
                  <span className="info-badge">{getQualityEmoji(move.quality)}</span>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <div className="move-history-footer">
        <button
          className="footer-btn"
          onClick={() => handleMoveClick(0)}
          disabled={selectedIndex === 0}
        >
          ⏮️ 起始
        </button>
        <button
          className="footer-btn"
          onClick={() => handleMoveClick(Math.max(0, selectedIndex - 1))}
          disabled={selectedIndex <= 0}
        >
          ⏪ 上一着
        </button>
        <button
          className="footer-btn"
          onClick={() => handleMoveClick(Math.min(history.length - 1, selectedIndex + 1))}
          disabled={selectedIndex >= history.length - 1}
        >
          下一着 &rarr;
        </button>
        <button
          className="footer-btn"
          onClick={() => handleMoveClick(history.length - 1)}
          disabled={selectedIndex === history.length - 1}
        >
          末尾 &raquo;
        </button>
      </div>
    </div>
  );
}

export default MoveHistory;
