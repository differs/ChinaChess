import { useAIStore } from '../../stores';
import './EvalBar.css';

interface EvalBarProps {
  showLabels?: boolean;
}

export function EvalBar({ showLabels = true }: EvalBarProps) {
  const { currentEvaluation, isThinking, currentDepth, currentNodes } = useAIStore();

  const evaluation = currentEvaluation;

  const winRate = evaluation && evaluation.winningChance != null ? evaluation.winningChance * 100 : 50;
  const barHeight = `${winRate}%`;

  const scoreText = evaluation && evaluation.rawScore != null
    ? (evaluation.rawScore > 0 ? `+${evaluation.rawScore.toFixed(1)}` : evaluation.rawScore.toFixed(1))
    : '--';

  const scoreClass = evaluation && evaluation.rawScore != null
    ? (evaluation.rawScore > 0 ? 'positive' : evaluation.rawScore < 0 ? 'negative' : '')
    : '';

  return (
    <div className="eval-bar">
      <div className="eval-section">
        <div className="eval-label">评估</div>
        <div className={`eval-value ${scoreClass}`}>
          {scoreText}
          {isThinking && <span className="thinking-indicator">🤔</span>}
        </div>
      </div>

      <div className="eval-bar-container">
        {showLabels && (
          <div className="eval-bar-label">
            <span className="eval-bar-label-red">红 {Math.round(winRate)}%</span>
            <span className="eval-bar-label-black">黑 {Math.round(100 - winRate)}%</span>
          </div>
        )}
        <div className="eval-bar-track">
          <div
            className="eval-bar-fill"
            style={{ height: barHeight }}
          />
        </div>
      </div>

      {isThinking && (
        <div className="search-info">
          <span>深度: {currentDepth || '-'}</span>
          <span>节点: {currentNodes?.toLocaleString() || '-'}</span>
        </div>
      )}
    </div>
  );
}

export default EvalBar;
