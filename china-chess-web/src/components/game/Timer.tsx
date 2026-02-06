import { useGameStore } from '../../stores';
import { Side, GameStatus } from '../../types/chess';
import { formatTime } from '../../utils/helpers';
import './Timer.css';

export function Timer() {
  const { redTime, blackTime, sideToMove, gameStatus } = useGameStore();

  const isRedTurn = sideToMove === Side.RED;
  const isPlaying = gameStatus === GameStatus.PLAYING;

  const displayRedTime = redTime ?? 600;
  const displayBlackTime = blackTime ?? 600;

  const isRedUrgent = displayRedTime <= 60 && displayRedTime > 0;
  const isBlackUrgent = displayBlackTime <= 60 && displayBlackTime > 0;
  const isRedTimeout = displayRedTime <= 0;
  const isBlackTimeout = displayBlackTime <= 0;

  return (
    <div className="timer">
      <div className={`timer-item timer-red ${isRedTurn && isPlaying ? 'active' : ''} ${isRedUrgent ? 'urgent' : ''} ${isRedTimeout ? 'timeout' : ''}`}>
        <div className="timer-label">🔴 红方</div>
        <div className="timer-display">{formatTime(displayRedTime)}</div>
        {isRedUrgent && <div className="timer-warning">!</div>}
      </div>

      <div className="timer-separator">:</div>

      <div className={`timer-item timer-black ${!isRedTurn && isPlaying ? 'active' : ''} ${isBlackUrgent ? 'urgent' : ''} ${isBlackTimeout ? 'timeout' : ''}`}>
        <div className="timer-label">⚫ 黑方</div>
        <div className="timer-display">{formatTime(displayBlackTime)}</div>
        {isBlackUrgent && <div className="timer-warning">!</div>}
      </div>

      {(isRedTimeout || isBlackTimeout) && (
        <div className="timer-overlay">
          <div className="timer-message">
            {isRedTimeout && '红方超时！黑方获胜'}
            {isBlackTimeout && '黑方超时！红方获胜'}
          </div>
        </div>
      )}
    </div>
  );
}

export default Timer;
