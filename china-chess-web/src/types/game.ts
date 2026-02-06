// 阵营
export enum Side {
  RED = 'red',
  BLACK = 'black',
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
