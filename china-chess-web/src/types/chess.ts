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
  hasMoved?: boolean;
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
  san?: string;
  lan?: string;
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
