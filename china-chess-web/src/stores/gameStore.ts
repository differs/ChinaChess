import { create } from 'zustand';
import { subscribeWithSelector } from 'zustand/middleware';
import { immer } from 'zustand/middleware/immer';
import { Side, GameStatus, Piece } from '../types/chess';
import { MoveRecord, EvaluationInfo } from '../types/protocol';

const INITIAL_FEN = 'rnbakabnr/9/1c5c1/p1p1p1p1p/9/9/P1P1P1P1P/1C5C1/9/RNBAKABNR w';

interface GameState {
  gameId: string | null;
  fen: string;
  sideToMove: Side;
  lastMove: { from: string; to: string } | null;
  history: MoveRecord[];
  inCheck: boolean;
  isCheckmate: boolean;
  isDraw: boolean;
  gameStatus: GameStatus;

  difficulty: string;
  mode: string;
  playerColor: Side;

  redTime: number | null;
  blackTime: number | null;
  activeTimer: Side | null;

  isThinking: boolean;
  currentEvaluation: EvaluationInfo | null;

  selectedSquare: string | null;
  validMoves: string[];

  piecePositions: Map<string, { piece: Piece; x: number; y: number }>;
  boardSize: number;

  setGameState: (state: {
    gameId?: string;
    fen?: string;
    sideToMove?: 'red' | 'black';
    lastMove?: { from: string; to: string } | null;
    history?: MoveRecord[];
    inCheck?: boolean;
    isCheckmate?: boolean;
    isDraw?: boolean;
    gameStatus?: string;
    redTime?: number | null;
    blackTime?: number | null;
  }) => void;
  selectSquare: (square: string | null) => void;
  setValidMoves: (moves: string[]) => void;
  addMoveToHistory: (move: MoveRecord) => void;
  updateEvaluation: (evaluation: EvaluationInfo) => void;
  setThinking: (thinking: boolean) => void;
  updateTimer: (side: Side, time: number) => void;
  resetGame: () => void;
  setBoardSize: (size: number) => void;
  makeMove: (from: string, to: string) => Promise<void>;
}

export const useGameStore = create<GameState>()(
  subscribeWithSelector(
    immer((set) => ({
      gameId: null,
      fen: INITIAL_FEN,
      sideToMove: Side.RED,
      lastMove: null,
      history: [],
      inCheck: false,
      isCheckmate: false,
      isDraw: false,
      gameStatus: GameStatus.PLAYING,
      difficulty: 'intermediate',
      mode: 'player_vs_ai',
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

      setGameState: (state) =>
        set((draft) => {
          if (state.gameId !== undefined) draft.gameId = state.gameId;
          if (state.fen !== undefined) draft.fen = state.fen;
          if (state.sideToMove !== undefined) {
            draft.sideToMove = state.sideToMove === 'red' ? Side.RED : Side.BLACK;
          }
          if (state.lastMove !== undefined) draft.lastMove = state.lastMove;
          if (state.history !== undefined) draft.history = state.history;
          if (state.inCheck !== undefined) draft.inCheck = state.inCheck;
          if (state.isCheckmate !== undefined) draft.isCheckmate = state.isCheckmate;
          if (state.isDraw !== undefined) draft.isDraw = state.isDraw;
          if (state.gameStatus !== undefined) {
            draft.gameStatus = mapGameStatus(state.gameStatus);
          }
          if (state.redTime !== undefined) draft.redTime = state.redTime;
          if (state.blackTime !== undefined) draft.blackTime = state.blackTime;
        }),

      selectSquare: (square) =>
        set((draft) => {
          draft.selectedSquare = square;
        }),

      clearSelection: () =>
        set((draft) => {
          draft.selectedSquare = null;
          draft.validMoves = [];
        }),

      setValidMoves: (moves) =>
        set((draft) => {
          draft.validMoves = moves;
        }),

      addMoveToHistory: (move) =>
        set((draft) => {
          draft.history.push(move);
        }),

      updateEvaluation: (evaluation) =>
        set((draft) => {
          draft.currentEvaluation = evaluation;
        }),

      setThinking: (thinking) =>
        set((draft) => {
          draft.isThinking = thinking;
        }),

      updateTimer: (side, time) =>
        set((draft) => {
          if (side === Side.RED) {
            draft.redTime = time;
          } else {
            draft.blackTime = time;
          }
        }),

      resetGame: () =>
        set((draft) => {
          draft.gameId = null;
          draft.fen = INITIAL_FEN;
          draft.sideToMove = Side.RED;
          draft.lastMove = null;
          draft.history = [];
          draft.inCheck = false;
          draft.isCheckmate = false;
          draft.isDraw = false;
          draft.gameStatus = GameStatus.PLAYING;
          draft.redTime = null;
          draft.blackTime = null;
          draft.activeTimer = null;
          draft.isThinking = false;
          draft.currentEvaluation = null;
          draft.selectedSquare = null;
          draft.validMoves = [];
        }),

      setBoardSize: (size) =>
        set((draft) => {
          draft.boardSize = size;
        }),

      makeMove: async (from, to) => {},
    }))
  )
);

function mapGameStatus(status: string): GameStatus {
  switch (status) {
    case 'playing':
      return GameStatus.PLAYING;
    case 'checkmate':
      return GameStatus.CHECKMATE;
    case 'stalemate':
      return GameStatus.STALEMATE;
    case 'check':
      return GameStatus.CHECK;
    default:
      return GameStatus.PLAYING;
  }
}
