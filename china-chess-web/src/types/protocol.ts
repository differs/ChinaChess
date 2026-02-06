// ==================== 消息基础格式 ====================

export interface WSMessage<T = unknown> {
  type: string;
  payload?: T;
}

// ==================== 计时控制 ====================

export interface TimeControlMsg {
  initialTime: number;
  increment: number;
  byoyomiPeriods?: number;
  byoyomiTime?: number;
}

// ==================== 客户端 -> 服务端消息 ====================

export type ClientMessage =
  | CreateGameMessage
  | MakeMoveMessage
  | RequestAIMessage
  | RequestEvaluationMessage
  | RequestLegalMovesMessage
  | UndoMoveMessage
  | ResignMessage
  | OfferDrawMessage
  | GetGameStateMessage;

export interface CreateGameMessage {
  type: 'createGame';
  difficulty?: string;
  mode?: string;
  timeControl?: TimeControlMsg;
  handicap?: string;
}

export interface MakeMoveMessage {
  type: 'makeMove';
  from: string;
  to: string;
}

export interface RequestAIMessage {
  type: 'requestAI';
  depth?: number;
  timeLimit?: number;
}

export interface RequestEvaluationMessage {
  type: 'requestEvaluation';
}

export interface RequestLegalMovesMessage {
  type: 'requestLegalMoves';
  square: string; // e.g., "a0"
}

export interface UndoMoveMessage {
  type: 'undoMove';
  steps: number;
}

export interface ResignMessage {
  type: 'resign';
}

export interface OfferDrawMessage {
  type: 'offerDraw';
}

export interface GetGameStateMessage {
  type: 'getGameState';
}

// ==================== 服务端 -> 客户端消息 ====================

export type ServerMessage =
  | GameStateMessage
  | AIMoveMessage
  | EvaluationMessage
  | LegalMovesMessage
  | GameEventMessage
  | ErrorMessage
  | AckMessage;

export interface GameStateMessage {
  type: 'gameState';
  gameId: string;
  fen: string;
  sideToMove: string;
  lastMove?: MoveInfo;
  history: MoveRecord[];
  inCheck: boolean;
  isCheckmate: boolean;
  isDraw: boolean;
  gameStatus: string;
  redTime?: number;
  blackTime?: number;
  evaluation?: EvaluationInfo;
}

export interface LegalMovesMessage {
  type: 'legalMoves';
  square: string;
  moves: string[]; // e.g., ["a0a1", "a0a2"]
}

export interface AIMoveMessage {
  type: 'aiMove';
  gameId: string;
  moveInfo: MoveInfo;
  evaluation: EvaluationInfo;
  principalVariation: string[];
  nodes: number;
  timeMs: number;
}

export interface EvaluationMessage {
  type: 'evaluation';
  evaluation: EvaluationInfo;
}

export interface GameEventMessage {
  type: 'gameEvent';
  eventType: string;
  message: string;
  details?: Record<string, unknown>;
}

export interface ErrorMessage {
  type: 'error';
  code: string;
  message: string;
}

export interface AckMessage {
  type: 'ack';
  requestId: string;
  success: boolean;
  error?: string;
}

// ==================== 共享数据结构 ====================

export interface MoveInfo {
  from: string;
  to: string;
  notation?: string;
  isCapture?: boolean;
}

export interface MoveRecord {
  notation: string;
  from: string;
  to: string;
  timeSpent?: number;
  evaluationBefore?: number;
  evaluationAfter?: number;
  quality?: string;
}

export interface EvaluationInfo {
  rawScore: number;
  winningChance: number;
  materialScore?: number;
  positionScore?: number;
  mobilityScore?: number;
  kingSafetyScore?: number;
  depth: number;
  nodes?: number;
}

// ==================== 工具函数 ====================

export function isGameState(msg: unknown): msg is GameStateMessage {
  return (msg as GameStateMessage).type === 'gameState';
}

export function isAIMove(msg: unknown): msg is AIMoveMessage {
  return (msg as AIMoveMessage).type === 'aiMove';
}

export function isEvaluation(msg: unknown): msg is EvaluationMessage {
  return (msg as EvaluationMessage).type === 'evaluation';
}

export function isLegalMoves(msg: unknown): msg is LegalMovesMessage {
  return (msg as LegalMovesMessage).type === 'legalMoves';
}

export function isGameEvent(msg: unknown): msg is GameEventMessage {
  return (msg as GameEventMessage).type === 'gameEvent';
}

export function isError(msg: unknown): msg is ErrorMessage {
  return (msg as ErrorMessage).type === 'error';
}

export function isAck(msg: unknown): msg is AckMessage {
  return (msg as AckMessage).type === 'ack';
}
