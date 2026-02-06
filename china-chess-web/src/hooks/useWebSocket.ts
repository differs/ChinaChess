import { useCallback, useRef } from 'react';
import {
  ServerMessage,
  GameStateMessage,
  AIMoveMessage,
  EvaluationMessage,
  LegalMovesMessage,
  GameEventMessage,
  ErrorMessage,
  isGameState,
  isAIMove,
  isEvaluation,
  isLegalMoves,
  isGameEvent,
  isError,
  ClientMessage,
} from '../types/protocol';
import { useGameStore, useAIStore, useUIStore } from '../stores';

let socket: WebSocket | null = null;
let isConnected = false;
let reconnectAttempts = 0;
let gameId: string | null = null;
let isConnecting = false;

function connect() {
  const serverUrl = 'ws://localhost:8080';

  if (isConnecting) {
    console.log('[WS] Already connecting, skipping...');
    return;
  }

  if (socket && (socket.readyState === WebSocket.OPEN || socket.readyState === WebSocket.CONNECTING)) {
    console.log('[WS] Socket already connected or connecting');
    return;
  }

  isConnecting = true;

  try {
    if (socket) {
      socket.close();
      socket = null;
    }

    socket = new WebSocket(serverUrl);

    socket.onopen = () => {
      console.log('[WS] Connected to', serverUrl);
      isConnected = true;
      isConnecting = false;
      reconnectAttempts = 0;
      useUIStore.getState().showToast({
        type: 'success',
        message: '连接成功',
      });
    };

    socket.onclose = (event) => {
      console.log('[WS] Disconnected:', event.code, event.reason);
      isConnected = false;
      isConnecting = false;
      const oldSocket = socket;
      socket = null;
      gameId = null;

      if (event.code !== 1000 && oldSocket) {
        handleReconnect();
      }
    };

    socket.onerror = () => {
      console.error('[WS] Error');
      isConnecting = false;
    };

    socket.onmessage = (event) => {
      handleMessage(event);
    };
  } catch {
    console.error('[WS] Failed to connect');
    isConnecting = false;
    useUIStore.getState().showToast({
      type: 'error',
      message: '连接失败，请检查后端服务是否启动',
    });
  }
}

function disconnect() {
  if (socket && socket.readyState === WebSocket.OPEN) {
    socket.close(1000, 'Client disconnect');
  }
  socket = null;
  isConnected = false;
  isConnecting = false;
  gameId = null;
}

function send(message: ClientMessage) {
  if (!socket || !isConnected) {
    console.warn('[WS] Cannot send: not connected');
    return;
  }
  socket.send(JSON.stringify(message));
}

function handleReconnect() {
  if (reconnectAttempts >= 5) {
    useUIStore.getState().showToast({
      type: 'error',
      message: '连接失败，请刷新页面重试',
    });
    return;
  }

  if (isConnecting || (socket && socket.readyState === WebSocket.CONNECTING)) {
    console.log('[WS] Still connecting, skip reconnect');
    return;
  }

  reconnectAttempts++;

  setTimeout(() => {
    connect();
  }, 2000 * reconnectAttempts);
}

function handleMessage(event: MessageEvent) {
  try {
    const message: ServerMessage = JSON.parse(event.data);

    if (isGameState(message)) {
      handleGameState(message);
    } else if (isAIMove(message)) {
      handleAIMove(message);
    } else if (isEvaluation(message)) {
      handleEvaluation(message);
    } else if (isLegalMoves(message)) {
      handleLegalMoves(message);
    } else if (isGameEvent(message)) {
      handleGameEvent(message);
    } else if (isError(message)) {
      handleError(message);
    }
  } catch (error) {
    console.error('[WS] Failed to parse message:', error);
  }
}

function handleLegalMoves(message: LegalMovesMessage) {
  console.log('[WS] LegalMoves for', message.square, ':', message.moves.length, 'moves');
  
  // Merge with existing valid moves
  const currentMoves = useGameStore.getState().validMoves;
  const otherMoves = currentMoves.filter(m => !m.startsWith(message.square));
  const newMoves = [...otherMoves, ...message.moves];
  
  useGameStore.getState().setValidMoves(newMoves);
}

function handleGameState(message: GameStateMessage) {
  console.log('[WS] GameState:', message.gameId);

  gameId = message.gameId;

  useGameStore.getState().setGameState({
    gameId: message.gameId,
    fen: message.fen,
    sideToMove: message.sideToMove as 'red' | 'black',
    lastMove: message.lastMove,
    history: message.history,
    inCheck: message.inCheck,
    isCheckmate: message.isCheckmate,
    isDraw: message.isDraw,
    gameStatus: mapGameStatus(message.gameStatus),
    redTime: message.redTime,
    blackTime: message.blackTime,
  });

  if (message.evaluation) {
    useAIStore.getState().updateEvaluation({
      rawScore: message.evaluation.rawScore,
      winningChance: message.evaluation.winningChance,
      materialScore: message.evaluation.materialScore ?? 0,
      positionScore: message.evaluation.positionScore ?? 0,
      mobilityScore: message.evaluation.mobilityScore ?? 0,
      kingSafetyScore: message.evaluation.kingSafetyScore ?? 0,
      depth: message.evaluation.depth,
    });
  }
}

function handleAIMove(message: AIMoveMessage) {
  console.log('[WS] AIMove:', message.moveInfo.from, '->', message.moveInfo.to);

  useGameStore.getState().addMoveToHistory({
    notation: `${message.moveInfo.from}${message.moveInfo.to}`,
    from: message.moveInfo.from,
    to: message.moveInfo.to,
    timeSpent: message.timeMs,
  });

  useAIStore.getState().updateEvaluation({
    rawScore: message.evaluation.rawScore,
    winningChance: message.evaluation.winningChance,
    materialScore: message.evaluation.materialScore ?? 0,
    positionScore: message.evaluation.positionScore ?? 0,
    mobilityScore: message.evaluation.mobilityScore ?? 0,
    kingSafetyScore: message.evaluation.kingSafetyScore ?? 0,
    depth: message.evaluation.depth,
  });

  useGameStore.getState().setThinking(false);
}

function handleEvaluation(message: EvaluationMessage) {
  console.log('[WS] Evaluation:', message.evaluation.rawScore);

  useAIStore.getState().updateEvaluation({
    rawScore: message.evaluation.rawScore,
    winningChance: message.evaluation.winningChance,
    materialScore: message.evaluation.materialScore ?? 0,
    positionScore: message.evaluation.positionScore ?? 0,
    mobilityScore: message.evaluation.mobilityScore ?? 0,
    kingSafetyScore: message.evaluation.kingSafetyScore ?? 0,
    depth: message.evaluation.depth,
  });
}

function handleGameEvent(message: GameEventMessage) {
  console.log('[WS] GameEvent:', message.eventType, message.message);

  const toast = useUIStore.getState().showToast;

  switch (message.eventType) {
    case 'check':
      playSound('check');
      toast({
        type: 'warning',
        message: '将军！',
        duration: 2000,
      });
      break;

    case 'checkmate':
      const winner = (message.details?.winner as string) === 'red' ? '红方' : '黑方';
      playSound('gameOver');
      toast({
        type: 'info',
        message: `将死！${winner}获胜`,
      });
      break;

    case 'gameOver':
      playSound('gameOver');
      const result = message.details?.result as string;
      if (result === 'resign') {
        const resignWinner = message.details?.winner === 'red' ? '红方' : '黑方';
        toast({
          type: 'info',
          message: `${resignWinner}获胜`,
        });
      } else {
        toast({
          type: 'info',
          message: message.message,
        });
      }
      break;

    case 'drawOffered':
      toast({
        type: 'info',
        message: message.message,
      });
      break;

    case 'timeout':
      toast({
        type: 'info',
        message: '超时判负',
      });
      break;

    case 'illegalMove':
      toast({
        type: 'error',
        message: '无效走法',
      });
      break;

    default:
      console.log('[Game Event]', message.eventType);
  }
}

function handleError(message: ErrorMessage) {
  console.error('[WS] Error:', message.code, message.message);

  useUIStore.getState().showToast({
    type: 'error',
    message: message.message,
  });
}

function playSound(type: string) {
  const sounds: Record<string, string> = {
    move: '/sounds/move.mp3',
    capture: '/sounds/capture.mp3',
    check: '/sounds/check.mp3',
    gameOver: '/sounds/game-end.mp3',
  };

  const soundUrl = sounds[type];
  if (soundUrl) {
    const audio = new Audio(soundUrl);
    audio.play().catch(() => {});
  }
}

function mapGameStatus(status: string): string {
  switch (status) {
    case 'playing':
      return 'playing';
    case 'RedWin':
      return 'checkmate';
    case 'BlackWin':
      return 'checkmate';
    case 'Draw':
      return 'draw';
    default:
      return status;
  }
}

export function useWebSocket() {
  return {
    isConnected,
    gameId,
    connect,
    disconnect,
    send,
  };
}

export function useGameActions() {
  const { difficulty } = useAIStore();
  const { gameId } = useWebSocket();

  const createGame = useCallback(() => {
    if (!isConnected) return;
    console.log('[WS] Sending createGame');
    send({
      type: 'createGame',
      difficulty,
    });
  }, [difficulty]);

  const makeMove = useCallback(
    (from: string, to: string) => {
      if (!isConnected) return;
      console.log('[WS] Sending makeMove:', from, '->', to);
      send({
        type: 'makeMove',
        from,
        to,
      });
    },
    []
  );

  const requestAIMove = useCallback(
    (depth?: number, timeLimit?: number) => {
      if (!isConnected) return;
      console.log('[WS] Sending requestAI');
      useGameStore.getState().setThinking(true);
      send({
        type: 'requestAI',
        depth: depth as number,
        timeLimit: timeLimit as number,
      });
    },
    []
  );

  const requestEvaluation = useCallback(() => {
    if (!isConnected) return;
    console.log('[WS] Sending requestEvaluation');
    send({
      type: 'requestEvaluation',
    });
  }, []);

  const requestLegalMoves = useCallback((square: string) => {
    if (!isConnected) return;
    console.log('[WS] Sending requestLegalMoves:', square);
    send({
      type: 'requestLegalMoves',
      square,
    });
  }, []);

  const undoMove = useCallback(
    (steps: number = 1) => {
      if (!isConnected) return;
      console.log('[WS] Sending undoMove:', steps);
      send({
        type: 'undoMove',
        steps,
      });
    },
    []
  );

  const resign = useCallback(() => {
    if (!isConnected) return;
    console.log('[WS] Sending resign');
    send({
      type: 'resign',
    });
  }, []);

  const offerDraw = useCallback(() => {
    if (!isConnected) return;
    console.log('[WS] Sending offerDraw');
    send({
      type: 'offerDraw',
    });
  }, []);

  const getGameState = useCallback(() => {
    if (!isConnected) return;
    console.log('[WS] Sending getGameState');
    send({
      type: 'getGameState',
    });
  }, []);

  return {
    createGame,
    makeMove,
    requestAIMove,
    requestEvaluation,
    requestLegalMoves,
    undoMove,
    resign,
    offerDraw,
    getGameState,
  };
}
