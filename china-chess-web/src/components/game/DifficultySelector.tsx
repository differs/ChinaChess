import React from 'react';
import { useAIStore } from '../../stores';
import { cn } from '../../utils/helpers';
import './DifficultySelector.css';

interface DifficultySelectorProps {
  showDescription?: boolean;
  compact?: boolean;
}

const difficulties = [
  {
    value: 'beginner',
    label: '入门',
    description: '适合初学者，AI随机性大',
    color: '#4CAF50',
    icon: '🌱',
    depth: '1-2层',
  },
  {
    value: 'casual',
    label: '休闲',
    description: '简单AI，适合练习',
    color: '#2196F3',
    icon: '🎮',
    depth: '3层',
  },
  {
    value: 'intermediate',
    label: '中级',
    description: '中等难度，有策略性',
    color: '#FF9800',
    icon: '⚔️',
    depth: '4-5层',
  },
  {
    value: 'advanced',
    label: '高级',
    description: '挑战性强',
    color: '#9C27B0',
    icon: '🏆',
    depth: '6-7层',
  },
  {
    value: 'expert',
    label: '专家',
    description: '大师水平',
    color: '#f44336',
    icon: '👑',
    depth: '8-10层',
  },
];

export const DifficultySelector: React.FC<DifficultySelectorProps> = ({
  showDescription = true,
  compact = false,
}) => {
  const { difficulty, setDifficulty } = useAIStore();

  if (compact) {
    return (
      <div className="difficulty-selector-compact">
        {difficulties.map((level) => (
          <button
            key={level.value}
            className={cn(
              'difficulty-btn-compact',
              difficulty === level.value && 'active'
            )}
            style={{
              '--difficulty-color': level.color,
            } as React.CSSProperties}
            onClick={() => setDifficulty(level.value)}
            title={level.description}
          >
            <span className="btn-icon">{level.icon}</span>
            <span className="btn-label">{level.label}</span>
          </button>
        ))}
      </div>
    );
  }

  return (
    <div className="difficulty-selector-full">
      <h3 className="selector-title">选择难度</h3>
      <div className="difficulty-list">
        {difficulties.map((level) => (
          <button
            key={level.value}
            className={cn(
              'difficulty-card',
              difficulty === level.value && 'active'
            )}
            style={{
              '--difficulty-color': level.color,
            } as React.CSSProperties}
            onClick={() => setDifficulty(level.value)}
          >
            <div className="card-header">
              <span className="card-icon">{level.icon}</span>
              <span className="card-label">{level.label}</span>
            </div>
            {showDescription && (
              <div className="card-description">{level.description}</div>
            )}
            <div className="card-depth">{level.depth}</div>
            {difficulty === level.value && (
              <div className="card-check">✓</div>
            )}
          </button>
        ))}
      </div>
    </div>
  );
};

// 难度指示器
export const DifficultyBadge: React.FC = () => {
  const { difficulty } = useAIStore();
  const level = difficulties.find((d) => d.value === difficulty);

  if (!level) return null;

  return (
    <span
      className="difficulty-badge"
      style={{
        '--difficulty-color': level.color,
      } as React.CSSProperties}
    >
      {level.icon} {level.label}
    </span>
  );
};
