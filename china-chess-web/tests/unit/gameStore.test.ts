import { describe, it, expect, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useGameStore } from '../../src/stores/gameStore';
import { Side, GameStatus } from '../../src/types/chess';

describe('GameStore', () => {
  beforeEach(() => {
    // Reset store state
    useGameStore.setState({
      gameId: null,
      fen: 'rnbakabnr/9/1c5c1/p1p1p1p1p/9/9/P1P1P1P1P/1C5C1/9/RNBAKABNR w',
      sideToMove: Side.RED,
      lastMove: null,
      history: [],
      inCheck: false,
      isCheckmate: false,
      isDraw: false,
      gameStatus: GameStatus.PLAYING,
      difficulty: 'medium',
      mode: 'ai',
      playerColor: Side.RED,
      redTime: null,
      blackTime: null,
      activeTimer: null,
      isThinking: false,
      currentEvaluation: null,
      selectedSquare: null,
      validMoves: [],
      piecePositions: new Map(),
      boardSize: 540,
    });
  });

  it('should have correct initial state', () => {
    const state = useGameStore.getState();
    expect(state.fen).toBeTruthy();
    expect(state.sideToMove).toBe(Side.RED);
    expect(state.gameStatus).toBe(GameStatus.PLAYING);
  });

  it('should update game state correctly', () => {
    const newState = {
      fen: 'test-fen-string',
      sideToMove: Side.BLACK,
    };

    useGameStore.getState().setGameState(newState);

    const state = useGameStore.getState();
    expect(state.fen).toBe('test-fen-string');
    expect(state.sideToMove).toBe(Side.BLACK);
  });

  it('should handle selectSquare', () => {
    useGameStore.getState().selectSquare('a1');
    expect(useGameStore.getState().selectedSquare).toBe('a1');
  });

  it('should handle clearSelection', () => {
    useGameStore.getState().selectSquare('a1');
    useGameStore.getState().setValidMoves(['a2', 'a3']);
    // @ts-ignore - clearSelection 存在但类型定义可能未更新
    useGameStore.getState().clearSelection();
    expect(useGameStore.getState().selectedSquare).toBeNull();
    expect(useGameStore.getState().validMoves).toEqual([]);
  });

  it('should set board size', () => {
    useGameStore.getState().setBoardSize(720);
    expect(useGameStore.getState().boardSize).toBe(720);
  });
});
