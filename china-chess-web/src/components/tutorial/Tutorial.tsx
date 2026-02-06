import { useCallback, useState, useEffect } from 'react';
import { useGameStore, useAIStore, useUIStore } from '../../stores';
import { cn } from '../../utils/helpers';
import './Tutorial.css';

interface TutorialStep {
  id: string;
  title: string;
  content: React.ReactNode;
  tip?: string;
  preview?: {
    icon: string;
    text: string;
  };
}

const tutorialSteps: TutorialStep[] = [
  {
    id: 'welcome',
    title: '欢迎来到中国象棋AI',
    content: '中国象棋是一种策略性棋类游戏，已有数千年的历史。在这个教程中，我们将学习如何与中国象棋AI进行对弈。',
    tip: '不用担心，中国象棋AI会适应你的水平，随时可以调整难度！',
    preview: {
      icon: '🎮',
      text: '选择难度，开始游戏',
    },
  },
  {
    id: 'pieces',
    title: '认识棋子',
    content: (
      <div>
        <p>中国象棋有7种棋子，每种棋子都有独特的走法：</p>
        <ul style={{ marginTop: '0.75rem', paddingLeft: '1.25rem' }}>
          <li><strong>将/帅</strong> - 只能在九宫格内移动</li>
          <li><strong>士/仕</strong> - 在九宫格内斜走一格</li>
          <li><strong>象/相</strong> - 走"田"字，不能过河</li>
          <li><strong>马</strong> - 先走一格直线，再斜走一格</li>
          <li><strong>车</strong> - 横竖走任意格数</li>
          <li><strong>炮</strong> - 移动同车，吃子需隔一子</li>
          <li><strong>兵/卒</strong> - 只能向前，过河后可横走</li>
        </ul>
      </div>
    ),
    preview: {
      icon: '♟️',
      text: '帅 / 将 - 双方的主帅',
    },
  },
  {
    id: 'board',
    title: '棋盘布局',
    content: '棋盘由10条横线和9条竖线组成，中间有"楚河汉界"。红方在下，黑方在上。每个交叉点可以放置棋子。',
    tip: '注意"楚河汉界"两侧，棋子不能越过！',
    preview: {
      icon: '🎯',
      text: '楚河汉界 - 棋盘中央的分界线',
    },
  },
  {
    id: 'movement',
    title: '如何走棋',
    content: '点击你想要移动的棋子，会显示所有合法的走法（绿色圆点）。再次点击目标位置即可移动。AI会自动思考并回应你的走法。',
    tip: '记得观察AI的评估胜率，它会告诉你当前局面的优劣！',
    preview: {
      icon: '👆',
      text: '点击棋子选择，点击目标移动',
    },
  },
  {
    id: 'winning',
    title: '取胜之道',
    content: '胜利的条件有两个：吃掉对方的将/帅，或者让对方无路可走（困毙）。你也可以通过超时或对方认输获胜。',
    tip: 'AI也会犯错误，抓住机会！',
    preview: {
      icon: '🏆',
      text: '吃掉对方的主帅即可获胜',
    },
  },
  {
    id: 'controls',
    title: '游戏控制',
    content: '底部有各种控制按钮：新局、悔棋、AI走棋、调整难度、认输、求和等。使用这些按钮来管理你的游戏。',
    preview: {
      icon: '⚙️',
      text: '随时可以调整AI难度',
    },
  },
];

interface TutorialProps {
  onComplete?: () => void;
}

export function Tutorial({ onComplete }: TutorialProps) {
  const [currentStep, setCurrentStep] = useState(0);
  const { showTutorial, setShowTutorial, setHasSeenTutorial } = useUIStore();
  const [isClosing, setIsClosing] = useState(false);

  const handleNext = () => {
    if (currentStep < tutorialSteps.length - 1) {
      setCurrentStep(currentStep + 1);
    } else {
      handleComplete();
    }
  };

  const handlePrevious = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
    }
  };

  const handleComplete = () => {
    setIsClosing(true);
    setTimeout(() => {
      setShowTutorial(false);
      setHasSeenTutorial(true);
      onComplete?.();
    }, 200);
  };

  const handleSkip = () => {
    handleComplete();
  };

  if (!showTutorial && !isClosing) {
    return null;
  }

  const step = tutorialSteps[currentStep];
  const progress = ((currentStep + 1) / tutorialSteps.length) * 100;

  return (
    <div className={cn('tutorial-overlay', isClosing && 'fade-out')}>
      <div className="tutorial-modal">
        <div className="tutorial-header">
          <h2>中国象棋AI 教程</h2>
          <div className="subtitle">第 {currentStep + 1} / {tutorialSteps.length} 步</div>
        </div>

        <div className="tutorial-content">
          <div style={{ width: '100%', height: '4px', background: 'rgba(255,255,255,0.2)', borderRadius: '2px', marginBottom: '1.5rem' }}>
            <div
              style={{
                width: `${progress}%`,
                height: '100%',
                background: 'white',
                borderRadius: '2px',
                transition: 'width 0.3s ease',
              }}
            />
          </div>

          {tutorialSteps.map((s, index) => (
            <div key={s.id} className={cn('tutorial-step', index === currentStep && 'active')}>
              <div className="step-number">第 {index + 1} 步</div>
              <h3>{s.title}</h3>
              {s.content}
              {s.tip && (
                <div className="tip">
                  <span className="tip-icon">💡</span>
                  <span className="tip-text">{s.tip}</span>
                </div>
              )}
              {s.preview && (
                <div className="tutorial-preview">
                  <div className="preview-title">提示</div>
                  <div className="preview-content">
                    <span className="preview-icon">{s.preview.icon}</span>
                    <span className="preview-text">{s.preview.text}</span>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>

        <div className="tutorial-footer">
          <div className="steps-indicator">
            {tutorialSteps.map((_, index) => (
              <div
                key={index}
                className={cn(
                  'step-dot',
                  index === currentStep && 'active',
                  index < currentStep && 'completed'
                )}
              />
            ))}
          </div>

          <div className="btn-group">
            {currentStep > 0 && (
              <button className="btn btn-secondary" onClick={handlePrevious}>
                上一步
              </button>
            )}
            <button className="btn btn-primary" onClick={handleNext}>
              {currentStep === tutorialSteps.length - 1 ? '完成' : '下一步'}
            </button>
            {currentStep < tutorialSteps.length - 1 && (
              <button className="btn btn-skip" onClick={handleSkip}>
                跳过教程
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default Tutorial;
