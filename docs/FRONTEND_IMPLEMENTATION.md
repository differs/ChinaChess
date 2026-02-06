# 中国象棋AI - 前端实现文档

## 一、项目概述

### 1.1 文档目的

本文档详细描述中国象棋AI平台的前端实现方案，基于Vite + React技术栈，通过WebSocket与后端Rust引擎进行实时通信。前端采用模块化架构设计，实现完整的对弈、教学、复盘功能。

### 1.2 技术选型

| 类别 | 技术选型 | 版本要求 | 说明 |
|------|---------|---------|------|
| 构建工具 | Vite | 5.x+ | 快速构建开发服务器 |
| 框架 | React | 18.x+ | 函数式组件 + Hooks |
| 语言 | TypeScript | 5.x+ | 类型安全 |
| 状态管理 | Zustand | 4.x+ | 轻量级状态管理 |
| 样式方案 | TailwindCSS | 3.x+ | 原子化CSS |
| 路由 | React Router | 6.x+ | 声明式路由 |
| WebSocket | 原生 WebSocket API | - | 无额外依赖 |
| 棋子渲染 | SVG | - | 矢量图形 |
| 动画库 | Framer Motion | 10.x+ | 声明式动画 |

### 1.3 项目结构

```
china-chess-web/
├── public/
│   ├── chess-assets/
│   │   ├── pieces/              # 棋子SVG资源
│   │   │   ├── red-king.svg
│   │   │   ├── red-advisor.svg
│   │   │   ├── red-bishop.svg
│   │   │   ├── red-knight.svg
│   │   │   ├── red-rook.svg
│   │   │   ├── red-cannon.svg
│   │   │   ├── red-pawn.svg
│   │   │   ├── black-king.svg
│   │   │   └── ...
│   │   └── themes/              # 棋盘主题
│   │       ├── classic/
│   │       ├── modern/
│   │       └── minimal/
│   └── sounds/                   # 音效文件
│       ├── move.mp3
│       ├── capture.mp3
│       ├── check.mp3
│       └── game-over.mp3
├── src/
│   ├── assets/                   # 静态资源
│   │   ├── fonts/
│   │   └── images/
│   ├── components/               # React组件
│   │   ├── chess/               # 棋盘相关
│   │   │   ├── Board.tsx
│   │   │   ├── Square.tsx
│   │   │   ├── Piece.tsx
│   │   │   ├── Coordinate.tsx
│   │   │   ├── MoveMarker.tsx
│   │   │   ├── LastMoveHighlight.tsx
│   │   │   ├── CheckIndicator.tsx
│   │   │   └── PromotionDialog.tsx
│   │   ├── game/                # 游戏控制
│   │   │   ├── GamePanel.tsx
│   │   │   ├── GameControls.tsx
│   │   │   ├── DifficultySelector.tsx
│   │   │   ├── ModeSelector.tsx
│   │   │   ├── Timer.tsx
│   │   │   ├── CapturedPieces.tsx
│   │   │   └── GameStatus.tsx
│   │   ├── analysis/            # 分析功能
│   │   │   ├── EvalBar.tsx
│   │   │   ├── EvalGraph.tsx
│   │   │   ├── MoveHistory.tsx
│   │   │   ├── MoveList.tsx
│   │   │   ├── VariationTree.tsx
│   │   │   ├── EnginePanel.tsx
│   │   │   └── StatsPanel.tsx
│   │   ├── tutorial/            # 教学功能
│   │   │   ├── TutorialLayout.tsx
│   │   │   ├── LessonViewer.tsx
│   │   │   ├── PracticeMode.tsx
│   │   │   ├── HintButton.tsx
│   │   │   ├── FeedbackDisplay.tsx
│   │   │   ├── ProgressTracker.tsx
│   │   │   └── AchievementBadge.tsx
│   │   ├── review/              # 复盘功能
│   │   │   ├── ReviewPanel.tsx
│   │   │   ├── SliderControl.tsx
│   │   │   ├── BranchPoint.tsx
│   │   │   ├── CommentEditor.tsx
│   │   │   └── ExportDialog.tsx
│   │   ├── ui/                  # 通用UI组件
│   │   │   ├── Button.tsx
│   │   │   ├── Modal.tsx
│   │   │   ├── Dialog.tsx
│   │   │   ├── Select.tsx
│   │   │   ├── Input.tsx
│   │   │   ├── Switch.tsx
│   │   │   ├── Slider.tsx
│   │   │   ├── Tooltip.tsx
│   │   │   ├── Dropdown.tsx
│   │   │   ├── Toast.tsx
│   │   │   ├── Loading.tsx
│   │   │   ├── Icon.tsx
│   │   │   └── Card.tsx
│   │   ├── layout/              # 布局组件
│   │   │   ├── Header.tsx
│   │   │   ├── Sidebar.tsx
│   │   │   ├── Footer.tsx
│   │   │   ├── GameLayout.tsx
│   │   │   ├── MainLayout.tsx
│   │   │   └── ModalContainer.tsx
│   │   └── index.ts
│   ├── hooks/                   # 自定义Hooks
│   │   ├── useChessGame.ts
│   │   ├── useWebSocket.ts
│   │   ├── useAI.ts
│   │   ├── useGameState.ts
│   │   ├── useMoveValidation.ts
│   │   ├── useTimer.ts
│   │   ├── useSound.ts
│   │   ├── useAnimation.ts
│   │   ├── useKeyboard.ts
│   │   ├── useTouchGestures.ts
│   │   └── useLocalStorage.ts
│   ├── stores/                  # Zustand状态管理
│   │   ├── gameStore.ts
│   │   ├── aiStore.ts
│   │   ├── uiStore.ts
│   │   ├── tutorialStore.ts
│   │   ├── reviewStore.ts
│   │   └── index.ts
│   ├── services/                 # 服务层
│   │   ├── chessService.ts
│   │   ├── notationService.ts
│   │   ├── fenService.ts
│   │   ├── api.ts
│   │   └── socketService.ts
│   ├── utils/                   # 工具函数
│   │   ├── coordinates.ts
│   │   ├── fenParser.ts
│   │   ├── moveFormatter.ts
│   │   ├── uciConverter.ts
│   │   ├── validators.ts
│   │   ├── formatters.ts
│   │   └── helpers.ts
│   ├── types/                   # TypeScript类型定义
│   │   ├── chess.ts
│   │   ├── protocol.ts
│   │   ├── game.ts
│   │   ├── tutorial.ts
│   │   ├── analysis.ts
│   │   └── ui.ts
│   ├── styles/                  # 全局样式
│   │   ├── globals.css
│   │   ├── themes.css
│   │   └── animations.css
│   ├── App.tsx
│   ├── main.tsx
│   └── vite-env.d.ts
├── index.html
├── package.json
├── tsconfig.json
├── vite.config.ts
├── tailwind.config.js
├── postcss.config.js
└── .env.example
```

## 二、核心类型定义

### 2.1 棋盘类型

```typescript
// src/types/chess.ts

// 棋子类型
export enum PieceType {
  KING = 'king',
  ADVISOR = 'advisor',
  BISHOP = 'bishop',
  KNIGHT = 'knight',
  ROOK = 'rook',
  CANNON = 'cannon',
  PAWN = 'pawn',
}

// 阵营
export enum Side {
  RED = 'red',
  BLACK = 'black',
}

// 棋子
export interface Piece {
  type: PieceType;
  side: Side;
  hasMoved?: boolean; // 用于兵过河识别
}

// 棋盘坐标 (0-8, 0-9)
export interface Position {
  x: number;
  y: number;
}

// 走法
export interface Move {
  from: Position;
  to: Position;
  promotion?: PieceType;
  capturedPiece?: Piece;
  san?: string; // 标准代数记谱法
  lan?: string; // 坐标记谱法
  isCheck?: boolean;
  isCheckmate?: boolean;
}

// FEN字符串
export type FEN = string;

// 棋盘状态
export interface BoardState {
  squares: (Piece | null)[][];
  sideToMove: Side;
  castlingRights?: CastlingRights;
  enPassantTarget?: Position | null;
  halfmoveClock: number;
  fullmoveNumber: number;
}

// 王车易位权限
export interface CastlingRights {
  whiteKingSide: boolean;
  whiteQueenSide: boolean;
  blackKingSide: boolean;
  blackQueenSide: boolean;
}

// 游戏状态
export enum GameStatus {
  PLAYING = 'playing',
  CHECK = 'check',
  CHECKMATE = 'checkmate',
  STALEMATE = 'stalemate',
  DRAW_BY_REPETITION = 'draw_by_repetition',
  DRAW_BY_FIFTY_MOVE = 'draw_by_fifty_move',
  DRAW_BY_AGREEMENT = 'draw_by_agreement',
  RESIGNED = 'resigned',
}

// 游戏结果
export enum GameResult {
  RED_WINS = 'red_wins',
  BLACK_WINS = 'black_wins',
  DRAW = 'draw',
}

// 难度等级
export enum DifficultyLevel {
  BEGINNER = 'beginner',
  CASUAL = 'casual',
  INTERMEDIATE = 'intermediate',
  ADVANCED = 'advanced',
  EXPERT = 'expert',
}

// 游戏模式
export enum GameMode {
  PLAYER_VS_AI = 'player_vs_ai',
  PLAYER_VS_PLAYER = 'player_vs_player',
  ANALYSIS = 'analysis',
  PUZZLE = 'puzzle',
}
```

### 2.2 WebSocket协议类型

```typescript
// src/types/protocol.ts

// 基础消息格式
export interface WSMessage<T = unknown> {
  type: string;
  payload: T;
  requestId?: string;
  timestamp: number;
}

// 客户端 -> 服务端消息

export interface CreateGamePayload {
  difficulty: DifficultyLevel;
  mode: GameMode;
  timeControl?: TimeControl;
  handicap?: Handicap;
}

export interface JoinGamePayload {
  gameId: string;
  playerName: string;
}

export interface MakeMovePayload {
  gameId: string;
  move: {
    from: string; // "a7" 格式
    to: string;
    promotion?: string;
  };
}

export interface RequestAIPayload {
  gameId: string;
  depth?: number;
  timeLimit?: number;
}

export interface RequestEvaluationPayload {
  gameId: string;
}

export interface UndoMovePayload {
  gameId: string;
  steps: number;
}

export interface ResignPayload {
  gameId: string;
}

export interface OfferDrawPayload {
  gameId: string;
}

// 服务端 -> 客户端消息

export interface GameStatePayload {
  gameId: string;
  fen: FEN;
  sideToMove: Side;
  lastMove?: {
    from: string;
    to: string;
  };
  history: MoveRecord[];
  inCheck: boolean;
  isCheckmate: boolean;
  isDraw: boolean;
  gameStatus: GameStatus;
  timeControl?: TimeControl;
  blackTime?: number;
  redTime?: number;
}

export interface AIMovePayload {
  gameId: string;
  move: {
    from: string;
    to: string;
  };
  evaluation: Evaluation;
  principalVariation: string[];
  nodes: number;
  timeMs: number;
}

export interface Evaluation {
  rawScore: number;
  winningChance: number;
  materialScore: number;
  positionScore: number;
  mobilityScore: number;
  kingSafetyScore: number;
  depth: number;
}

export interface MoveRecord {
  notation: string;
  from: string;
  to: string;
  timeSpent: number;
  evaluationBefore?: number;
  evaluationAfter?: number;
  quality?: MoveQuality;
}

export enum MoveQuality {
  BEST = 'best',
  GOOD = 'good',
  ACCEPTABLE = 'acceptable',
  INACCURACY = 'inaccuracy',
  MISTAKE = 'mistake',
  BLUNDER = 'blunder',
}

export interface GameEventPayload {
  gameId: string;
  event: GameEventType;
  details?: Record<string, unknown>;
}

export type GameEventType =
  | 'check'
  | 'checkmate'
  | 'draw'
  | 'illegalMove'
  | 'timeout'
  | 'disconnect'
  | 'playerJoined'
  | 'playerLeft'
  | 'drawOffered';

export interface ErrorPayload {
  code: string;
  message: string;
}

export interface AckPayload {
  requestId: string;
  success: boolean;
  error?: string;
}

// 计时控制
export interface TimeControl {
  initialTime: number; // 秒
  increment: number; // 秒
  overtime?: OvertimeConfig;
}

export interface OvertimeConfig {
  byoyomi?: {
    periods: number;
    periodTime: number;
  };
  fischerDelay?: number;
}
```

### 2.3 游戏类型

```typescript
// src/types/game.ts

import { Side, DifficultyLevel, GameMode, GameStatus, GameResult } from './chess';
import { Evaluation, TimeControl } from './protocol';

export interface GameConfig {
  id: string;
  mode: GameMode;
  difficulty?: DifficultyLevel;
  timeControl?: TimeControl;
  playerColor: Side;
}

export interface GameInfo {
  id: string;
  config: GameConfig;
  status: GameStatus;
  result?: GameResult;
  startTime: Date;
  endTime?: Date;
}

export interface Player {
  name: string;
  side: Side;
  isAI: boolean;
  rating?: number;
}

export interface AIDifficultyConfig {
  depth: number;
  maxTimeMs: number;
  randomFactor: number;
  mistakeRate: number;
}

export interface GameStats {
  totalMoves: number;
  totalTime: number;
  averageMoveTime: number;
  captureCount: number;
  checkCount: number;
}

export interface PositionAnalysis {
  fen: string;
  evaluation: Evaluation;
  bestMove?: string;
  principalVariation: string[];
  depth: number;
  nodes: number;
}
```

## 三、状态管理设计

### 3.1 游戏状态Store

```typescript
// src/stores/gameStore.ts

import { create } from 'zustand';
import { subscribeWithSelector } from 'zustand/middleware';
import { immer } from 'zustand/middleware/immer';
import { Side, GameStatus, DifficultyLevel, GameMode, Piece } from '@/types/chess';
import { GameStatePayload, MoveRecord, Evaluation } from '@/types/protocol';

interface GameState {
  // 游戏基本信息
  gameId: string | null;
  fen: string;
  sideToMove: Side;
  lastMove: { from: string; to: string } | null;
  history: MoveRecord[];
  inCheck: boolean;
  isCheckmate: boolean;
  isDraw: boolean;
  gameStatus: GameStatus;

  // 游戏配置
  difficulty: DifficultyLevel;
  mode: GameMode;
  playerColor: Side;

  // 计时
  redTime: number | null;
  blackTime: number | null;
  activeTimer: Side | null;

  // AI状态
  isThinking: boolean;
  currentEvaluation: Evaluation | null;

  // 用户交互
  selectedSquare: string | null;
  validMoves: string[];
  highlightedSquares: string[];

  // 棋子位置缓存
  piecePositions: Map<string, { piece: Piece; x: number; y: number }>;

  // 操作
  setGameState: (state: GameStatePayload) => void;
  selectSquare: (square: string | null) => void;
  setValidMoves: (moves: string[]) => void;
  addMoveToHistory: (move: MoveRecord) => void;
  updateEvaluation: (evaluation: Evaluation) => void;
  setThinking: (thinking: boolean) => void;
  updateTimer: (side: Side, time: number) => void;
  makeMove: (from: string, to: string) => Promise<void>;
  requestAIMove: () => Promise<void>;
  undoMove: (steps: number) => Promise<void>;
  resign: () => Promise<void>;
  offerDraw: () => Promise<void>;
  acceptDraw: () => Promise<void>;
  resetGame: () => void;
}

export const useGameStore = create<GameState>()(
  subscribeWithSelector(
    immer((set, get) => ({
      // 初始状态
      gameId: null,
      fen: 'rnbakabnr/9/1c5c1/p1p1p1p1p/9/9/P1P1P1P1P/1C5C1/9/RNBAKABNR w',
      sideToMove: Side.RED,
      lastMove: null,
      history: [],
      inCheck: false,
      isCheckmate: false,
      isDraw: false,
      gameStatus: GameStatus.PLAYING,
      difficulty: DifficultyLevel.INTERMEDIATE,
      mode: GameMode.PLAYER_VS_AI,
      playerColor: Side.RED,
      redTime: null,
      blackTime: null,
      activeTimer: null,
      isThinking: false,
      currentEvaluation: null,
      selectedSquare: null,
      validMoves: [],
      highlightedSquares: [],
      piecePositions: new Map(),

      // 方法实现
      setGameState: (state) =>
        set((draft) => {
          draft.gameId = state.gameId;
          draft.fen = state.fen;
          draft.sideToMove = state.sideToMove;
          draft.lastMove = state.lastMove || null;
          draft.history = state.history;
          draft.inCheck = state.inCheck;
          draft.isCheckmate = state.isCheckmate;
          draft.isDraw = state.isDraw;
          draft.gameStatus = state.gameStatus;
        }),

      selectSquare: (square) =>
        set((draft) => {
          draft.selectedSquare = square;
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

      makeMove: async (from, to) => {
        const { gameId, mode } = get();
        if (!gameId) return;

        const ws = useWebSocket.getState();
        await ws.send({
          type: 'makeMove',
          payload: { gameId, move: { from, to } },
          requestId: crypto.randomUUID(),
          timestamp: Date.now(),
        });
      },

      requestAIMove: async () => {
        const { gameId, difficulty } = get();
        if (!gameId) return;

        const depth = getAIDepth(difficulty);
        const ws = useWebSocket.getState();
        await ws.send({
          type: 'requestAI',
          payload: { gameId, depth },
          requestId: crypto.randomUUID(),
          timestamp: Date.now(),
        });
      },

      undoMove: async (steps) => {
        const { gameId } = get();
        if (!gameId) return;

        const ws = useWebSocket.getState();
        await ws.send({
          type: 'undoMove',
          payload: { gameId, steps },
          requestId: crypto.randomUUID(),
          timestamp: Date.now(),
        });
      },

      resign: async () => {
        const { gameId } = get();
        if (!gameId) return;

        const ws = useWebSocket.getState();
        await ws.send({
          type: 'resign',
          payload: { gameId },
          requestId: crypto.randomUUID(),
          timestamp: Date.now(),
        });
      },

      offerDraw: async () => {
        const { gameId } = get();
        if (!gameId) return;

        const ws = useWebSocket.getState();
        await ws.send({
          type: 'offerDraw',
          payload: { gameId },
          requestId: crypto.randomUUID(),
          timestamp: Date.now(),
        });
      },

      acceptDraw: async () => {
        const { gameId } = get();
        if (!gameId) return;

        const ws = useWebSocket.getState();
        await ws.send({
          type: 'acceptDraw',
          payload: { gameId },
          requestId: crypto.randomUUID(),
          timestamp: Date.now(),
        });
      },

      resetGame: () =>
        set((draft) => {
          draft.gameId = null;
          draft.fen = 'rnbakabnr/9/1c5c1/p1p1p1p1p/9/9/P1P1P1P1P/1C5C1/9/RNBAKABNR w';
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
          draft.highlightedSquares = [];
        }),
    }))
  )
);

function getAIDepth(difficulty: DifficultyLevel): number {
  switch (difficulty) {
    case DifficultyLevel.BEGINNER:
      return 1;
    case DifficultyLevel.CASUAL:
      return 3;
    case DifficultyLevel.INTERMEDIATE:
      return 4;
    case DifficultyLevel.ADVANCED:
      return 6;
    case DifficultyLevel.EXPERT:
      return 8;
    default:
      return 4;
  }
}
```

### 3.2 AI状态Store

```typescript
// src/stores/aiStore.ts

import { create } from 'zustand';
import { immer } from 'zustand/middleware/immer';
import { DifficultyLevel, AIDifficultyConfig } from '@/types/game';
import { Evaluation } from '@/types/protocol';

interface AIState {
  // AI配置
  difficulty: DifficultyLevel;
  difficultyConfig: AIDifficultyConfig;

  // 当前思考状态
  isThinking: boolean;
  currentDepth: number;
  currentNodes: number;
  currentTime: number;
  currentEvaluation: Evaluation | null;
  principalVariation: string[];

  // AI配置
  enablePonder: boolean;
  showEvaluation: boolean;
  showPV: boolean;
  autoMove: boolean;

  // 设置
  setDifficulty: (difficulty: DifficultyLevel) => void;
  updateConfig: (config: Partial<AIDifficultyConfig>) => void;
  setThinking: (thinking: boolean) => void;
  updateEvaluation: (evaluation: Evaluation, pv?: string[]) => void;
  setConfig: (key: keyof AIState, value: unknown) => void;
}

const difficultyConfigs: Record<DifficultyLevel, AIDifficultyConfig> = {
  [DifficultyLevel.BEGINNER]: {
    depth: 1,
    maxTimeMs: 500,
    randomFactor: 0.3,
    mistakeRate: 0.2,
  },
  [DifficultyLevel.CASUAL]: {
    depth: 3,
    maxTimeMs: 1500,
    randomFactor: 0.15,
    mistakeRate: 0.1,
  },
  [DifficultyLevel.INTERMEDIATE]: {
    depth: 4,
    maxTimeMs: 3000,
    randomFactor: 0.05,
    mistakeRate: 0.03,
  },
  [DifficultyLevel.ADVANCED]: {
    depth: 6,
    maxTimeMs: 8000,
    randomFactor: 0.02,
    mistakeRate: 0.01,
  },
  [DifficultyLevel.EXPERT]: {
    depth: 8,
    maxTimeMs: 15000,
    randomFactor: 0.0,
    mistakeRate: 0.0,
  },
};

export const useAIStore = create<AIState>()(
  immer((set) => ({
    difficulty: DifficultyLevel.INTERMEDIATE,
    difficultyConfig: difficultyConfigs[DifficultyLevel.INTERMEDIATE],
    isThinking: false,
    currentDepth: 0,
    currentNodes: 0,
    currentTime: 0,
    currentEvaluation: null,
    principalVariation: [],
    enablePonder: false,
    showEvaluation: true,
    showPV: true,
    autoMove: false,

    setDifficulty: (difficulty) =>
      set((draft) => {
        draft.difficulty = difficulty;
        draft.difficultyConfig = difficultyConfigs[difficulty];
      }),

    updateConfig: (config) =>
      set((draft) => {
        Object.assign(draft.difficultyConfig, config);
      }),

    setThinking: (thinking) =>
      set((draft) => {
        draft.isThinking = thinking;
      }),

    updateEvaluation: (evaluation, pv) =>
      set((draft) => {
        draft.currentEvaluation = evaluation;
        if (pv) {
          draft.principalVariation = pv;
        }
      }),

    setConfig: (key, value) =>
      set((draft) => {
        (draft as Record<string, unknown>)[key] = value;
      }),
  }))
);
```

## 四、核心组件实现

### 4.1 棋盘组件

```tsx
// src/components/chess/Board.tsx

import React, { useCallback, useMemo, useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useGameStore } from '@/stores/gameStore';
import { useUIStore } from '@/stores/uiStore';
import { Square } from './Square';
import { Piece } from './Piece';
import { MoveMarker } from './MoveMarker';
import { LastMoveHighlight } from './LastMoveHighlight';
import { CheckIndicator } from './CheckIndicator';
import { coordinates } from '@/utils/coordinates';
import { Side, Piece as PieceType } from '@/types/chess';
import './Board.css';

interface BoardProps {
  flipped?: boolean;
  interactive?: boolean;
  showCoordinates?: boolean;
  showMoveMarkers?: boolean;
  onMove?: (from: string, to: string) => void;
  highlightedMoves?: { from: string; to: string }[];
}

export const Board: React.FC<BoardProps> = ({
  flipped = false,
  interactive = true,
  showCoordinates = true,
  showMoveMarkers = true,
  onMove,
  highlightedMoves = [],
}) => {
  const {
    fen,
    selectedSquare,
    validMoves,
    lastMove,
    inCheck,
    gameStatus,
  } = useGameStore();

  const { theme } = useUIStore();
  const [board, setBoard] = useState<(PieceType | null)[][]>([]);
  const [fromSquare, setFromSquare] = useState<string | null>(null);

  // 解析FEN
  useEffect(() => {
    setBoard(parseFenToBoard(fen));
  }, [fen]);

  // 处理格子点击
  const handleSquareClick = useCallback(
    (file: number, rank: number) => {
      if (!interactive) return;

      const squareName = coordinates.toAlgebraic(
        flipped ? 8 - file : file,
        flipped ? 9 - rank : rank
      );

      if (fromSquare) {
        // 尝试走棋
        const moveNotation = `${fromSquare}${squareName}`;
        if (validMoves.includes(moveNotation)) {
          onMove?.(fromSquare, squareName);
          setFromSquare(null);
        } else {
          // 检查是否点击了己方棋子
          const piece = board[rank][file];
          if (piece && piece.side === (fen.includes('w') ? Side.RED : Side.BLACK)) {
            setFromSquare(squareName);
          } else {
            setFromSquare(null);
          }
        }
      } else {
        const piece = board[rank][file];
        if (piece) {
          setFromSquare(squareName);
        }
      }
    },
    [board, fromSquare, validMoves, interactive, onMove, fen, flipped]
  );

  // 获取可走位置
  const targetSquares = useMemo(() => {
    if (!fromSquare) return [];
    return validMoves
      .filter((m) => m.startsWith(fromSquare))
      .map((m) => m.slice(2));
  }, [fromSquare, validMoves]);

  // 渲染格子
  const squares = useMemo(() => {
    const result: React.ReactNode[] = [];
    for (let y = 0; y < 10; y++) {
      for (let x = 0; x < 9; x++) {
        const isDark = (x + y) % 2 === 1;
        const squareX = flipped ? 8 - x : x;
        const squareY = flipped ? 9 - y : y;
        const squareName = coordinates.toAlgebraic(squareX, squareY);
        const piece = board[y]?.[x];
        const isSelected = selectedSquare === squareName;
        const isLastMove =
          lastMove &&
          (lastMove.from === squareName || lastMove.to === squareName);
        const isTarget = targetSquares.includes(squareName);
        const isCheck = inCheck && piece?.type === PieceType.KING;

        result.push(
          <div key={`${x}-${y}`} className="board-square-wrapper">
            <Square
              x={x}
              y={y}
              isDark={isDark}
              isSelected={isSelected}
              isLastMove={isLastMove}
              isTarget={isTarget}
              onClick={() => handleSquareClick(x, y)}
            >
              {piece && (
                <Piece
                  type={piece.type}
                  side={piece.side}
                  isSelected={isSelected}
                />
              )}
              {showMoveMarkers && isTarget && (
                <MoveMarker type={piece ? 'ring' : 'dot'} />
              )}
              {isCheck && <CheckIndicator side={piece!.side} />}
            </Square>
            {showCoordinates && x === 0 && (
              <Coordinate
                value={9 - y}
                isRedSide={!flipped}
                position="left"
              />
            )}
            {showCoordinates && y === 9 && (
              <Coordinate
                value={String.fromCharCode(97 + x)}
                isRedSide={!flipped}
                position="bottom"
              />
            )}
          </div>
        );
      }
    }
    return result;
  }, [
    board,
    flipped,
    selectedSquare,
    lastMove,
    targetSquares,
    inCheck,
    showCoordinates,
    showMoveMarkers,
    handleSquareClick,
  ]);

  return (
    <div className={`chess-board board-${theme}`}>
      <AnimatePresence mode="wait">
        <motion.div
          className="board-inner"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          {squares}
        </motion.div>
      </AnimatePresence>
    </div>
  );
};

function parseFenToBoard(fen: string): (PieceType | null)[][] {
  const rows = fen.split(' ')[0].split('/');
  const board: (PieceType | null)[][] = [];

  for (const row of rows) {
    const boardRow: (PieceType | null)[] = [];
    let charIndex = 0;

    for (const char of row) {
      if (char >= '1' && char <= '9') {
        const emptyCount = parseInt(char);
        for (let i = 0; i < emptyCount; i++) {
          boardRow.push(null);
        }
      } else {
        boardRow.push(parseFENChar(char));
      }
      charIndex++;
    }
    board.push(boardRow);
  }

  return board;
}

function parseFENChar(char: string): PieceType | null {
  const pieceMap: Record<string, PieceType> = {
    K: PieceType.KING,
    A: PieceType.ADVISOR,
    B: PieceType.BISHOP,
    N: PieceType.KNIGHT,
    R: PieceType.ROOK,
    C: PieceType.CANNON,
    P: PieceType.PAWN,
    k: PieceType.KING,
    a: PieceType.ADVISOR,
    b: PieceType.BISHOP,
    n: PieceType.KNIGHT,
    r: PieceType.ROOK,
    c: PieceType.CANNON,
    p: PieceType.PAWN,
  };

  return pieceMap[char] || null;
}
```

### 4.2 棋子组件

```tsx
// src/components/chess/Piece.tsx

import React from 'react';
import { motion } from 'framer-motion';
import { PieceType, Side } from '@/types/chess';
import { useTheme } from '@/hooks/useTheme';
import './Piece.css';

interface PieceProps {
  type: PieceType;
  side: Side;
  isSelected?: boolean;
  isDragging?: boolean;
  size?: 'small' | 'medium' | 'large';
  onClick?: () => void;
}

const pieceNames: Record<Side, Record<PieceType, string>> = {
  [Side.RED]: {
    [PieceType.KING]: '帅',
    [PieceType.ADVISOR]: '仕',
    [PieceType.BISHOP]: '相',
    [PieceType.KNIGHT]: '马',
    [PieceType.ROOK]: '车',
    [PieceType.CANNON]: '炮',
    [PieceType.PAWN]: '兵',
  },
  [Side.BLACK]: {
    [PieceType.KING]: '将',
    [PieceType.ADVISOR]: '士',
    [PieceType.BISHOP]: '象',
    [PieceType.KNIGHT]: '马',
    [PieceType.ROOK]: '车',
    [PieceType.CANNON]: '炮',
    [PieceType.PAWN]: '卒',
  },
};

const pieceSvgPaths: Record<Side, Record<PieceType, string>> = {
  [Side.RED]: {
    [PieceType.KING]:
      'M4.5,2 C3,2 1.5,3.5 1.5,5 L1.5,9 C1.5,10.5 3,12 4.5,12 C6,12 7.5,10.5 7.5,9 L7.5,5 C7.5,3.5 6,2 4.5,2 Z M2.5,5 L6.5,5 M4.5,2 L4.5,5',
    [PieceType.ADVISOR]:
      'M4.5,3 C3,3 2,4 2,5 L2,8 C2,9 3,10 4.5,10 C6,10 7,9 7,8 L7,5 C7,4 6,3 4.5,3 Z M3,6 L6,6 M4.5,3 L4.5,5',
    [PieceType.BISHOP]:
      'M4.5,2 C2,2 0.5,4 0.5,6 L0.5,9 C0.5,10.5 2,12 4.5,12 C7,12 8.5,10.5 8.5,9 L8.5,6 C8.5,4 7,2 4.5,2 Z M4.5,5 L4.5,9',
    [PieceType.KNIGHT]:
      'M4.5,2 C2,2 1,3.5 1,5 L1,8 C1,9.5 2.5,11 4.5,11 L5.5,11 L5.5,8 L6.5,8 L6.5,11 L7.5,11 C8,11 8.5,10.5 8.5,9 L8.5,6 C8.5,4.5 7.5,3 6,3 L6,5 L4,5 L4,3 C3,3 2.5,3.5 2.5,4.5 L2.5,4 C2,4 2,4 2,4 L2,6 L4,6 L4,2 Z',
    [PieceType.ROOK]:
      'M4.5,1.5 L1,1.5 L1,2 L2,2 L2,11 L3,11 L3,2 L6,2 L6,11 L7,11 L7,2 L8,2 L8,1.5 L4.5,1.5 Z',
    [PieceType.CANNON]:
      'M4.5,2 C3,2 1.5,3 1.5,4.5 L1.5,9 C1.5,10.5 3,11.5 4.5,11.5 C6,11.5 7.5,10.5 7.5,9 L7.5,4.5 C7.5,3 6,2 4.5,2 Z M3,5 L6,5',
    [PieceType.PAWN]:
      'M4.5,3 C3,3 2,4 2,5.5 L2,9 C2,10.5 3.5,11.5 4.5,11.5 C5.5,11.5 7,10.5 7,9 L7,5.5 C7,4 6,3 4.5,3 Z',
  },
  // Black pieces would have similar paths
};

export const Piece: React.FC<PieceProps> = ({
  type,
  side,
  isSelected = false,
  isDragging = false,
  size = 'medium',
  onClick,
}) => {
  const sizeMap = {
    small: 36,
    medium: 48,
    large: 64,
  };

  const pieceSize = sizeMap[size];
  const fontSize = pieceSize * 0.5;
  const name = pieceNames[side][type];

  return (
    <motion.div
      className={`chess-piece piece-${side.toLowerCase()} piece-${type.toLowerCase()} ${
        isSelected ? 'selected' : ''
      } ${isDragging ? 'dragging' : ''}`}
      style={{
        width: pieceSize,
        height: pieceSize,
        fontSize,
      }}
      whileHover={{ scale: 1.1 }}
      whileTap={{ scale: 0.95 }}
      onClick={onClick}
      drag={isDragging}
      dragMomentum={false}
      initial={{ scale: 0, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      exit={{ scale: 0, opacity: 0 }}
      transition={{ type: 'spring', stiffness: 300, damping: 25 }}
    >
      <svg
        viewBox="0 0 9 13"
        width="100%"
        height="100%"
        className="piece-svg"
      >
        <path
          d={pieceSvgPaths[side][type]}
          fill={side === Side.RED ? '#c41e3a' : '#1a1a1a'}
          stroke={side === Side.RED ? '#8b0000' : '#000000'}
          strokeWidth="0.2"
        />
      </svg>
      <span
        className="piece-character"
        style={{
          color: side === Side.RED ? '#fff' : '#fff',
          textShadow:
            side === Side.RED
              ? '0 0 2px #8b0000'
              : '0 0 2px #000000',
        }}
      >
        {name}
      </span>
    </motion.div>
  );
};
```

### 4.3 评估条组件

```tsx
// src/components/analysis/EvalBar.tsx

import React, { useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useGameStore } from '@/stores/gameStore';
import { useAIStore } from '@/stores/aiStore';
import './EvalBar.css';

export const EvalBar: React.FC = () => {
  const { currentEvaluation, isThinking, currentDepth } = useAIStore();
  const { sideToMove, playerColor } = useGameStore();

  const evaluation = useMemo(() => {
    if (!currentEvaluation) return null;

    // rawScore > 0 表示红方优势，< 0 表示黑方优势
    const score = currentEvaluation.rawScore;
    const winningChance = currentEvaluation.winningChance;

    // 转换为0-100的显示值
    const normalizedScore = Math.max(-10, Math.min(10, score / 100));
    const displayValue = ((normalizedScore + 10) / 20) * 100;

    return {
      score,
      winningChance,
      displayValue,
      isPositive: score > 0,
      depth: currentEvaluation.depth,
    };
  }, [currentEvaluation]);

  if (!evaluation) {
    return (
      <div className="eval-bar empty">
        <div className="eval-empty-text">
          {isThinking ? 'AI思考中...' : '等待评估'}
        </div>
      </div>
    );
  }

  const isRedPerspective = playerColor === 'red';
  const barHeight = isRedPerspective
    ? evaluation.winningChance * 100
    : (1 - evaluation.winningChance) * 100;

  return (
    <div className="eval-bar">
      <AnimatePresence mode="wait">
        <motion.div
          className="eval-bar-fill"
          style={{ height: `${barHeight}%` }}
          initial={{ height: 0 }}
          animate={{ height: barHeight }}
          exit={{ height: 0 }}
          transition={{ duration: 0.3 }}
          key={evaluation.winningChance}
        >
          <div
            className={`eval-indicator ${
              evaluation.isPositive ? 'red' : 'black'
            }`}
          >
            {evaluation.isPositive ? '红方优势' : '黑方优势'}
          </div>
        </motion.div>
      </AnimatePresence>

      <div className="eval-info">
        <div className="eval-score">
          {evaluation.score > 0 ? '+' : ''}
          {evaluation.score.toFixed(1)}
        </div>
        <div className="eval-percent">
          红方 {(evaluation.winningChance * 100).toFixed(1)}%
        </div>
        <div className="eval-depth">深度 {evaluation.depth}</div>
      </div>

      {isThinking && (
        <motion.div
          className="eval-thinking"
          animate={{ opacity: [0.5, 1, 0.5] }}
          transition={{ duration: 1, repeat: Infinity }}
        >
          思考中...
        </motion.div>
      )}
    </div>
  );
};
```

### 4.4 WebSocket Hook

```typescript
// src/hooks/useWebSocket.ts

import { useCallback, useEffect, useRef, useState } from 'react';
import { create } from 'zustand';
import { WSMessage } from '@/types/protocol';
import { useGameStore } from '@/stores/gameStore';
import { useUIStore } from '@/stores/uiStore';

interface WSState {
  socket: WebSocket | null;
  isConnected: boolean;
  reconnectAttempts: number;
  maxReconnectAttempts: number;
  reconnectDelay: number;

  connect: (url?: string) => void;
  disconnect: () => void;
  send: <T>(message: WSMessage<T>) => Promise<void>;
  onMessage: (event: MessageEvent) => void;
  handleReconnect: () => void;
}

export const useWebSocketStore = create<WSState>((set, get) => ({
  socket: null,
  isConnected: false,
  reconnectAttempts: 0,
  maxReconnectAttempts: 5,
  reconnectDelay: 2000,

  connect: (url = 'ws://localhost:8080/ws') => {
    const { disconnect } = get();
    disconnect();

    const socket = new WebSocket(url);

    socket.onopen = () => {
      console.log('[WS] Connected');
      set({
        isConnected: true,
        reconnectAttempts: 0,
        socket,
      });
    };

    socket.onclose = (event) => {
      console.log('[WS] Disconnected:', event.code, event.reason);
      set({ isConnected: false, socket: null });

      // 自动重连
      if (event.code !== 1000) {
        get().handleReconnect();
      }
    };

    socket.onerror = (error) => {
      console.error('[WS] Error:', error);
    };

    socket.onmessage = (event) => {
      get().onMessage(event);
    };

    set({ socket });
  },

  disconnect: () => {
    const { socket } = get();
    if (socket) {
      socket.close(1000, 'Client disconnect');
      set({ socket: null, isConnected: false });
    }
  },

  send: async (message) => {
    const { socket, isConnected } = get();
    if (!socket || !isConnected) {
      throw new Error('WebSocket not connected');
    }

    socket.send(JSON.stringify(message));
  },

  onMessage: (event) => {
    try {
      const message: WSMessage = JSON.parse(event.data);
      const { type, payload } = message;

      switch (type) {
        case 'gameState':
          useGameStore.getState().setGameState(payload);
          break;

        case 'aiMove':
          useGameStore.getState().addMoveToHistory({
            notation: `${payload.move.from}${payload.move.to}`,
            from: payload.move.from,
            to: payload.move.to,
            timeSpent: 0,
          });
          useGameStore.getState().updateEvaluation(payload.evaluation);
          useGameStore.getState().setThinking(false);
          break;

        case 'evaluation':
          useGameStore.getState().updateEvaluation(payload);
          break;

        case 'gameEvent':
          handleGameEvent(payload);
          break;

        case 'error':
          useUIStore.getState().showToast({
            type: 'error',
            message: payload.message,
          });
          break;

        case 'ack':
          if (!payload.success) {
            console.error('[WS] Ack error:', payload.error);
          }
          break;

        default:
          console.log('[WS] Unknown message type:', type);
      }
    } catch (error) {
      console.error('[WS] Failed to parse message:', error);
    }
  },

  handleReconnect: () => {
    const { reconnectAttempts, maxReconnectAttempts, reconnectDelay, connect } =
      get();

    if (reconnectAttempts >= maxReconnectAttempts) {
      useUIStore.getState().showToast({
        type: 'error',
        message: '连接失败，请刷新页面重试',
      });
      return;
    }

    set((state) => ({ reconnectAttempts: state.reconnectAttempts + 1 }));

    setTimeout(() => {
      connect();
    }, reconnectDelay * (reconnectAttempts + 1));
  },
}));

// 游戏事件处理
function handleGameEvent(payload: {
  event: string;
  gameId: string;
  details?: Record<string, unknown>;
}) {
  const { event } = payload;
  const toast = useUIStore.getState().showToast;

  switch (event) {
    case 'check':
      toast({
        type: 'warning',
        message: '将军！',
      });
      break;

    case 'checkmate':
      const winner =
        payload.details?.winner === 'red' ? '红方' : '黑方';
      toast({
        type: 'info',
        message: `将死！${winner}获胜`,
      });
      break;

    case 'draw':
      toast({
        type: 'info',
        message: '和棋',
      });
      break;

    case 'timeout':
      toast({
        type: 'info',
        message: '超时判负',
      });
      break;

    case 'playerLeft':
      toast({
        type: 'warning',
        message: '对手已断开连接',
      });
      break;

    default:
      console.log('[Game Event]', event);
  }
}

// 便捷Hook
export const useWebSocket = () => {
  const store = useWebSocketStore();
  return {
    isConnected: store.isConnected,
    connect: store.connect,
    disconnect: store.disconnect,
    send: store.send,
  };
};
```

## 五、工具函数

### 5.1 坐标转换

```typescript
// src/utils/coordinates.ts

// 坐标系统:
// x: 0-8 (从左到右)
// y: 0-9 (从上到下，红方在y=6-9)

// FEN坐标: a1 在左上角 (x=0, y=9)
// 我们的坐标: a1 在左下角 (x=0, y=0)

const FILES = 'abcdefghi';
const RANKS = '0123456789';

export const coordinates = {
  // 转换为代数记谱法 (x=0, y=0) -> "a1"
  toAlgebraic(x: number, y: number): string {
    return `${FILES[x]}${RANKS[y]}`;
  },

  // 从代数记谱法解析
  fromAlgebraic(algebraic: string): { x: number; y: number } | null {
    if (algebraic.length !== 2) return null;

    const file = algebraic[0].toLowerCase();
    const rank = algebraic[1];

    const x = FILES.indexOf(file);
    const y = RANKS.indexOf(rank);

    if (x === -1 || y === -1) return null;

    return { x, y };
  },

  // FEN坐标转内部坐标
  // FEN: a1 (左上) -> 内部: a1 (左下)
  fenToInternal(fenX: number, fenY: number): { x: number; y: number } {
    return {
      x: fenX,
      y: 9 - fenY,
    };
  },

  // 内部坐标转FEN坐标
  internalToFen(x: number, y: number): { fenX: number; fenY: number } {
    return {
      fenX: x,
      fenY: 9 - y,
    };
  },

  // 验证坐标是否有效
  isValid(x: number, y: number): boolean {
    return x >= 0 && x <= 8 && y >= 0 && y <= 9;
  },

  // 获取两个位置之间的曼哈顿距离
  manhattanDistance(
    from: { x: number; y: number },
    to: { x: number; y: number }
  ): number {
    return Math.abs(from.x - to.x) + Math.abs(from.y - to.y);
  },

  // 获取两个位置之间的欧几里得距离
  euclideanDistance(
    from: { x: number; y: number },
    to: { x: number; y: number }
  ): number {
    return Math.sqrt(Math.pow(from.x - to.x, 2) + Math.pow(from.y - to.y, 2));
  },

  // 检查是否在同一行
  isSameRank(from: { x: number; y: number }, to: { x: number; y: number }): boolean {
    return from.y === to.y;
  },

  // 检查是否在同一列
  isSameFile(from: { x: number; y: number }, to: { x: number; y: number }): boolean {
    return from.x === to.x;
  },

  // 检查是否在对角线上
  isDiagonal(from: { x: number; y: number }, to: { x: number; y: number }): boolean {
    return Math.abs(from.x - to.x) === Math.abs(from.y - to.y);
  },

  // 获取方向
  getDirection(from: { x: number; y: number }, to: { x: number; y: number }): { dx: number; dy: number } {
    return {
      dx: Math.sign(to.x - from.x),
      dy: Math.sign(to.y - from.y),
    };
  },

  // 遍历两点之间的路径
  *walkPath(
    from: { x: number; y: number },
    to: { x: number; y: number }
  ): Generator<{ x: number; y: number }> {
    const { dx, dy } = coordinates.getDirection(from, to);
    let current = { x: from.x + dx, y: from.y + dy };

    while (
      current.x !== to.x ||
      current.y !== to.y
    ) {
      yield current;
      current = { x: current.x + dx, y: current.y + dy };
    }
  },
};
```

### 5.2 FEN解析器

```typescript
// src/utils/fenParser.ts

import { Side, PieceType, Piece } from '@/types/chess';

export interface ParsedFEN {
  board: (Piece | null)[][];
  sideToMove: Side;
  castlingRights: {
    whiteKingSide: boolean;
    whiteQueenSide: boolean;
    blackKingSide: boolean;
    blackQueenSide: boolean;
  };
  enPassantTarget: { x: number; y: number } | null;
  halfmoveClock: number;
  fullmoveNumber: number;
}

export function parseFEN(fen: string): ParsedFEN {
  const parts = fen.split(' ');

  if (parts.length < 4) {
    throw new Error('Invalid FEN: insufficient parts');
  }

  const board = parseBoard(parts[0]);
  const sideToMove = parts[1] === 'w' ? Side.RED : Side.BLACK;
  const castlingRights = parseCastlingRights(parts[2]);
  const enPassantTarget = parseEnPassant(parts[3]);
  const halfmoveClock = parseInt(parts[4]) || 0;
  const fullmoveNumber = parseInt(parts[5]) || 1;

  return {
    board,
    sideToMove,
    castlingRights,
    enPassantTarget,
    halfmoveClock,
    fullmoveNumber,
  };
}

function parseBoard(boardString: string): (Piece | null)[][] {
  const rows = boardString.split('/');
  const board: (Piece | null)[][] = [];

  for (const row of rows) {
    const boardRow: (Piece | null)[] = [];

    for (const char of row) {
      if (char >= '1' && char <= '9') {
        const emptyCount = parseInt(char);
        for (let i = 0; i < emptyCount; i++) {
          boardRow.push(null);
        }
      } else {
        boardRow.push(parsePieceChar(char));
      }
    }

    board.push(boardRow);
  }

  return board;
}

function parsePieceChar(char: string): Piece | null {
  const isUpperCase = char === char.toUpperCase();
  const side = isUpperCase ? Side.RED : Side.BLACK;

  const pieceTypeMap: Record<string, PieceType> = {
    K: PieceType.KING,
    A: PieceType.ADVISOR,
    B: PieceType.BISHOP,
    N: PieceType.KNIGHT,
    R: PieceType.ROOK,
    C: PieceType.CANNON,
    P: PieceType.PAWN,
  };

  const upperChar = char.toUpperCase();
  const pieceType = pieceTypeMap[upperChar];

  if (!pieceType) {
    return null;
  }

  return {
    type: pieceType,
    side,
    hasMoved: false,
  };
}

function parseCastlingRights(castlingString: string): ParsedFEN['castlingRights'] {
  return {
    whiteKingSide: castlingString.includes('K'),
    whiteQueenSide: castlingString.includes('Q'),
    blackKingSide: castlingString.includes('k'),
    blackQueenSide: castlingString.includes('q'),
  };
}

function parseEnPassant(enPassantString: string): ParsedFEN['enPassantTarget'] {
  if (enPassantString === '-') {
    return null;
  }

  const x = 'abcdefghi'.indexOf(enPassantString[0]);
  const y = parseInt(enPassantString[1]);

  return { x, y };
}

export function boardToFEN(board: (Piece | null)[][]): string {
  let fen = '';

  for (let y = 0; y < 10; y++) {
    let row = '';
    let emptyCount = 0;

    for (let x = 0; x < 9; x++) {
      const piece = board[y]?.[x];

      if (!piece) {
        emptyCount++;
      } else {
        if (emptyCount > 0) {
          row += emptyCount.toString();
          emptyCount = 0;
        }
        const char = pieceCharToFEN(piece);
        row += char;
      }
    }

    if (emptyCount > 0) {
      row += emptyCount.toString();
    }

    fen += row + (y < 9 ? '/' : '');
  }

  return fen;
}

function pieceCharToFEN(piece: Piece): string {
  const charMap: Record<Side, Record<PieceType, string>> = {
    [Side.RED]: {
      [PieceType.KING]: 'K',
      [PieceType.ADVISOR]: 'A',
      [PieceType.BISHOP]: 'B',
      [PieceType.KNIGHT]: 'N',
      [PieceType.ROOK]: 'R',
      [PieceType.CANNON]: 'C',
      [PieceType.PAWN]: 'P',
    },
    [Side.BLACK]: {
      [PieceType.KING]: 'k',
      [PieceType.ADVISOR]: 'a',
      [PieceType.BISHOP]: 'b',
      [PieceType.KNIGHT]: 'n',
      [PieceType.ROOK]: 'r',
      [PieceType.CANNON]: 'c',
      [PieceType.PAWN]: 'p',
    },
  };

  return charMap[piece.side][piece.type];
}
```

## 六、样式设计

### 6.1 TailwindCSS配置

```javascript
// tailwind.config.js

/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        // 棋盘颜色
        board: {
          light: '#F0D9B5',
          dark: '#B58863',
          lightDark: '#769656',
          darkDark: '#EEEED2',
        },
        // 棋子颜色
        piece: {
          red: {
            primary: '#c41e3a',
            dark: '#8b0000',
            light: '#ff4d6d',
          },
          black: {
            primary: '#1a1a1a',
            dark: '#000000',
            light: '#4d4d4d',
          },
        },
        // 主题色
        primary: {
          50: '#fef2f2',
          100: '#fee2e2',
          200: '#fecaca',
          300: '#fca5a5',
          400: '#f87171',
          500: '#ef4444',
          600: '#dc2626',
          700: '#b91c1c',
          800: '#991b1b',
          900: '#7f1d1d',
        },
      },
      fontFamily: {
        sans: ['Inter', 'Noto Sans SC', 'system-ui', 'sans-serif'],
        serif: ['Noto Serif SC', 'SimSun', 'serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
      animation: {
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'fade-in': 'fadeIn 0.3s ease-out',
        'slide-up': 'slideUp 0.3s ease-out',
        'scale-in': 'scaleIn 0.2s ease-out',
        'bounce-soft': 'bounceSoft 0.5s ease-out',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideUp: {
          '0%': { transform: 'translateY(10px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
        scaleIn: {
          '0%': { transform: 'scale(0.9)', opacity: '0' },
          '100%': { transform: 'scale(1)', opacity: '1' },
        },
        bounceSoft: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-5px)' },
        },
      },
    },
  },
  plugins: [],
};
```

### 6.2 全局样式

```css
/* src/styles/globals.css */

@tailwind base;
@tailwind components;
@tailwind utilities;

:root {
  /* 经典棋盘 */
  --board-light: #F0D9B5;
  --board-dark: #B58863;
  --board-light-dark: #769656;
  --board-dark-dark: #EEEED2;

  /* 选中高亮 */
  --highlight-selected: rgba(255, 255, 0, 0.4);
  --highlight-last-move: rgba(255, 255, 0, 0.3);
  --highlight-valid: rgba(0, 0, 0, 0.2);
  --highlight-check: rgba(255, 0, 0, 0.5);

  /* 阴影 */
  --shadow-sm: 0 1px 2px 0 rgb(0 0 0 / 0.05);
  --shadow-md: 0 4px 6px -1px rgb(0 0 0 / 0.1);
  --shadow-lg: 0 10px 15px -3px rgb(0 0 0 / 0.1);
}

.dark {
  --board-light: #769656;
  --board-dark: #EEEED2;
  --board-light-dark: #769656;
  --board-dark-dark: #EEEED2;
}

/* 基础样式 */
body {
  @apply antialiased;
  font-family: 'Inter', 'Noto Sans SC', system-ui, sans-serif;
}

/* 棋盘容器 */
.chess-board {
  @apply relative;
  @apply bg-gray-800;
  @apply rounded-lg;
  @apply shadow-xl;
  @apply overflow-hidden;
  @apply select-none;
  user-select: none;
}

/* 格子 */
.board-square {
  @apply absolute;
  @apply flex items-center justify-center;
  @apply cursor-pointer;
  transition: background-color 0.15s ease;
}

.board-square.light {
  background-color: var(--board-light);
}

.board-square.dark {
  background-color: var(--board-dark);
}

.board-square.selected {
  background-color: var(--highlight-selected) !important;
}

.board-square.last-move {
  background-color: var(--highlight-last-move) !important;
}

.board-square.target {
  @apply cursor-pointer;
}

/* 棋子动画 */
.chess-piece {
  @apply relative;
  @apply flex items-center justify-center;
  @apply rounded-full;
  @apply shadow-md;
  cursor: grab;
  transition: transform 0.15s ease, box-shadow 0.15s ease;
}

.chess-piece:hover {
  transform: scale(1.05);
  z-index: 10;
}

.chess-piece.dragging {
  cursor: grabbing;
  @apply shadow-2xl;
  z-index: 50;
}

/* 棋子SVG */
.piece-svg {
  @apply absolute inset-0;
}

/* 棋子字符 */
.piece-character {
  @apply relative z-10;
  font-family: 'Noto Serif SC', 'SimSun', serif;
  font-weight: bold;
}

/* 走法标记 */
.move-marker-dot {
  @apply absolute rounded-full;
  @apply bg-black/30;
}

.move-marker-ring {
  @apply absolute rounded-full border-2;
  @apply border-black/30;
}

/* 评估条 */
.eval-bar {
  @apply relative;
  @apply w-8;
  @apply bg-gradient-to-b;
  @apply from-red-600 via-white to-black;
  @apply rounded-lg;
  @apply overflow-hidden;
  @apply shadow-md;
}

/* 按钮样式 */
.btn {
  @apply inline-flex items-center justify-center;
  @apply px-4 py-2;
  @apply font-medium;
  @apply rounded-lg;
  @apply transition-all duration-200;
  @apply focus:outline-none focus:ring-2;
  @apply disabled:opacity-50 disabled:cursor-not-allowed;
}

.btn-primary {
  @apply bg-primary-600 text-white;
  @apply hover:bg-primary-700;
  @apply focus:ring-primary-500;
}

.btn-secondary {
  @apply bg-gray-200 text-gray-800;
  @apply hover:bg-gray-300;
  @apply focus:ring-gray-400;
}

.btn-danger {
  @apply bg-red-600 text-white;
  @apply hover:bg-red-700;
  @apply focus:ring-red-500;
}

/* 对话框 */
.modal-overlay {
  @apply fixed inset-0;
  @apply bg-black/50;
  @apply flex items-center justify-center;
  @apply z-50;
  animation: fadeIn 0.2s ease-out;
}

.modal-content {
  @apply bg-white dark:bg-gray-800;
  @apply rounded-xl;
  @apply shadow-2xl;
  @apply max-w-lg w-full;
  @apply p-6;
  animation: scaleIn 0.2s ease-out;
}
```

## 七、性能优化

### 7.1 React性能优化策略

```typescript
// 1. 使用React.memo包装静态组件
export const Square = React.memo<SquareProps>(
  ({ isDark, isSelected, isLastMove, isTarget, children, onClick }) => {
    return (
      <div
        className={`board-square ${isDark ? 'dark' : 'light'} ${
          isSelected ? 'selected' : ''
        } ${isLastMove ? 'last-move' : ''}`}
        onClick={onClick}
      >
        {children}
        {isTarget && <MoveMarker />}
      </div>
    );
  },
  (prev, next) => {
    // 自定义比较函数
    return (
      prev.isDark === next.isDark &&
      prev.isSelected === next.isSelected &&
      prev.isLastMove === next.isLastMove &&
      prev.isTarget === next.isTarget &&
      prev.onClick === next.onClick
    );
  }
);

// 2. 使用useMemo优化计算
const validMoves = useMemo(() => {
  if (!selectedSquare) return [];
  return calculateValidMoves(board, selectedSquare);
}, [board, selectedSquare]);

// 3. 使用useCallback优化回调
const handleSquareClick = useCallback(
  (x: number, y: number) => {
    // 处理点击逻辑
  },
  [dependencies]
);

// 4. 虚拟列表优化长列表
import { FixedSizeList as List } from 'react-window';

const MoveHistoryList: React.FC<{ moves: Move[] }> = ({ moves }) => (
  <List
    height={400}
    itemCount={moves.length}
    itemSize={32}
    width="100%"
  >
    {({ index, style }) => (
      <div style={style} className="move-item">
        {moves[index]}
      </div>
    )}
  </List>
);
```

### 7.2 图片和资源优化

```typescript
// 使用SVG Sprite或动态导入
const PieceSVG: React.FC<PieceProps> = ({ type, side, size }) => {
  const svgPath = useMemo(() => {
    return getPiecePath(type, side);
  }, [type, side]);

  return (
    <svg viewBox="0 0 9 13" width={size} height={size}>
      <path d={svgPath} />
    </svg>
  );
};

// 使用WebP格式图片
// <img src="/chess-assets/pieces/red-king.webp" alt="红帅" />
```

## 八、测试策略

### 8.1 单元测试示例

```typescript
// src/utils/__tests__/coordinates.test.ts

import { coordinates } from '../coordinates';

describe('coordinates', () => {
  describe('toAlgebraic', () => {
    it('should convert (0, 0) to a1', () => {
      expect(coordinates.toAlgebraic(0, 0)).toBe('a1');
    });

    it('should convert (8, 9) to i10', () => {
      expect(coordinates.toAlgebraic(8, 9)).toBe('i0');
    });

    it('should convert (4, 5) to e6', () => {
      expect(coordinates.toAlgebraic(4, 5)).toBe('e6');
    });
  });

  describe('fromAlgebraic', () => {
    it('should parse a1 to (0, 0)', () => {
      expect(coordinates.fromAlgebraic('a1')).toEqual({ x: 0, y: 0 });
    });

    it('should parse invalid input to null', () => {
      expect(coordinates.fromAlgebraic('x1')).toBeNull();
    });
  });

  describe('isValid', () => {
    it('should return true for valid coordinates', () => {
      expect(coordinates.isValid(0, 0)).toBe(true);
      expect(coordinates.isValid(8, 9)).toBe(true);
      expect(coordinates.isValid(4, 5)).toBe(true);
    });

    it('should return false for invalid coordinates', () => {
      expect(coordinates.isValid(-1, 0)).toBe(false);
      expect(coordinates.isValid(9, 0)).toBe(false);
      expect(coordinates.isValid(0, 10)).toBe(false);
    });
  });

  describe('walkPath', () => {
    it('should yield all squares between from and to', () => {
      const path = [...coordinates.walkPath({ x: 0, y: 0 }, { x: 0, y: 3 })];
      expect(path).toEqual([
        { x: 0, y: 1 },
        { x: 0, y: 2 },
      ]);
    });
  });
});
```

### 8.2 集成测试

```typescript
// src/components/chess/__tests__/Board.test.tsx

import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { Board } from '../Board';
import { useGameStore } from '@/stores/gameStore';

// Mock stores
jest.mock('@/stores/gameStore');
jest.mock('@/stores/uiStore');

describe('Board', () => {
  const defaultProps = {
    flipped: false,
    interactive: true,
    showCoordinates: true,
    showMoveMarkers: true,
  };

  beforeEach(() => {
    (useGameStore as unknown as jest.Mock).mockReturnValue({
      fen: 'rnbakabnr/9/1c5c1/p1p1p1p1p/9/9/P1P1P1P1P/1C5C1/9/RNBAKABNR w',
      selectedSquare: null,
      validMoves: [],
      lastMove: null,
      inCheck: false,
      gameStatus: 'playing',
    });
  });

  it('should render 90 squares', () => {
    render(<Board {...defaultProps} />);
    expect(screen.getByTestId('chess-board')).toBeInTheDocument();
  });

  it('should highlight selected square', () => {
    (useGameStore as unknown as jest.Mock).mockReturnValue({
      ...useGameStore(null),
      selectedSquare: 'a1',
    });

    render(<Board {...defaultProps} />);
    const square = screen.getByTestId('square-a1');
    expect(square).toHaveClass('selected');
  });

  it('should call onMove when clicking valid target', () => {
    const onMove = jest.fn();
    (useGameStore as unknown as jest.Mock).mockReturnValue({
      ...useGameStore(null),
      selectedSquare: 'a1',
      validMoves: ['a1a2', 'a1b3'],
    });

    render(<Board {...defaultProps} onMove={onMove} />);

    const targetSquare = screen.getByTestId('square-a2');
    fireEvent.click(targetSquare);

    expect(onMove).toHaveBeenCalledWith('a1', 'a2');
  });
});
```

---

*文档版本: 1.0.0*
*创建时间: 2024年*
*最后更新: 2024年*
