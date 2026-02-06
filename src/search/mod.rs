//! 搜索引擎模块
//! 实现AlphaBeta搜索

use crate::chess::evaluation::Evaluator;
use crate::chess::move_gen::MoveGenerator;
use crate::chess::{Board, Move, Position};
use rand::prelude::*;
use std::time::{Duration, Instant};

/// 搜索配置
#[derive(Debug, Clone)]
pub struct SearchConfig {
    pub max_time_ms: u64,
    pub max_depth: usize,
    pub quiescence_depth: usize,
    pub verbose: bool,
}

impl Default for SearchConfig {
    fn default() -> Self {
        SearchConfig {
            max_time_ms: 5000,
            max_depth: 4,
            quiescence_depth: 3,
            verbose: false,
        }
    }
}

/// 搜索结果
#[derive(Debug, Clone)]
pub struct SearchResult {
    pub best_move: Move,
    pub evaluation: i32,
    pub depth: usize,
    pub nodes: u64,
    pub time: Duration,
    pub pv: Vec<Move>,
}

impl SearchResult {
    pub fn new(
        best_move: Move,
        evaluation: i32,
        depth: usize,
        nodes: u64,
        time: Duration,
        pv: Vec<Move>,
    ) -> Self {
        SearchResult {
            best_move,
            evaluation,
            depth,
            nodes,
            time,
            pv,
        }
    }

    pub fn win_rate(&self) -> f32 {
        1.0 / (1.0 + (-(self.evaluation as f32) / 100.0).exp())
    }
}

/// 搜索引擎 trait
pub trait SearchEngine: Send + Sync {
    fn search(&self, position: &Position, config: SearchConfig) -> SearchResult;
    fn name(&self) -> String;
}

/// AlphaBeta搜索引擎
pub struct AlphaBetaEngine {
    pub depth: usize,
    pub quiescence_depth: usize,
}

impl AlphaBetaEngine {
    pub fn new(depth: usize) -> Self {
        AlphaBetaEngine {
            depth,
            quiescence_depth: 3,
        }
    }

    pub fn search_board(&self, board: &Board, config: SearchConfig) -> SearchResult {
        let start_time = Instant::now();
        let side = board.side_to_move();

        let mut alpha = -100000;
        let mut beta = 100000;
        let mut best_move = Move::new(0, 0, 0, 0);
        let mut nodes = 0;
        let mut pv = Vec::new();

        let moves = MoveGenerator::generate_legal_moves(board, side);

        if moves.is_empty() {
            return SearchResult {
                best_move: Move::new(0, 0, 0, 0),
                evaluation: if board.is_in_check(side) { -10000 } else { 0 },
                depth: 0,
                nodes: 1,
                time: start_time.elapsed(),
                pv: Vec::new(),
            };
        }

        for mv in moves {
            if let Ok(new_board) = board.make_move(&mv) {
                let value =
                    -self.alpha_beta(&new_board, config.max_depth as i32 - 1, -beta, -alpha);
                nodes += 1;

                if value > alpha {
                    alpha = value;
                    best_move = mv;
                    pv.insert(0, mv);
                }
            }
        }

        SearchResult {
            best_move,
            evaluation: alpha,
            depth: config.max_depth,
            nodes,
            time: start_time.elapsed(),
            pv,
        }
    }

    fn alpha_beta(&self, board: &Board, depth: i32, alpha: i32, beta: i32) -> i32 {
        if depth <= 0 {
            return self.quiescence_search(board, self.quiescence_depth as i32, alpha, beta);
        }

        let side = board.side_to_move();
        let moves = MoveGenerator::generate_legal_moves(board, side);

        if moves.is_empty() {
            return if board.is_in_check(side) { -10000 } else { 0 };
        }

        let mut alpha = alpha;
        for mv in moves {
            if let Ok(new_board) = board.make_move(&mv) {
                let value = -self.alpha_beta(&new_board, depth - 1, -beta, -alpha);

                if value >= beta {
                    return beta;
                }
                if value > alpha {
                    alpha = value;
                }
            }
        }

        alpha
    }

    fn quiescence_search(&self, board: &Board, depth: i32, mut alpha: i32, beta: i32) -> i32 {
        if depth <= 0 {
            return Evaluator::evaluate(board, 0).raw_score;
        }

        let stand_pat = Evaluator::evaluate(board, 0).raw_score;
        if stand_pat >= beta {
            return beta;
        }
        if stand_pat > alpha {
            alpha = stand_pat;
        }

        let moves = MoveGenerator::generate_captures(board, board.side_to_move());

        for mv in moves {
            if let Ok(new_board) = board.make_move(&mv) {
                let value = -self.quiescence_search(&new_board, depth - 1, -beta, -alpha);

                if value >= beta {
                    return beta;
                }
                if value > alpha {
                    alpha = value;
                }
            }
        }

        alpha
    }
}

impl SearchEngine for AlphaBetaEngine {
    fn search(&self, position: &Position, config: SearchConfig) -> SearchResult {
        self.search_board(&position.board, config)
    }

    fn name(&self) -> String {
        format!("AlphaBeta-{}", self.depth)
    }
}

/// 随机搜索引擎
pub struct RandomEngine;

impl RandomEngine {
    pub fn new() -> Self {
        RandomEngine
    }

    pub fn search(&self, board: &Board) -> Move {
        let moves = MoveGenerator::generate_legal_moves(board, board.side_to_move());

        if moves.is_empty() {
            return Move::new(0, 0, 0, 0);
        }

        let mut rng = rand::thread_rng();
        moves[rng.gen_range(0..moves.len())]
    }
}

impl SearchEngine for RandomEngine {
    fn search(&self, position: &Position, _config: SearchConfig) -> SearchResult {
        let start_time = Instant::now();
        let mv = self.search(&position.board);

        SearchResult {
            best_move: mv,
            evaluation: 0,
            depth: 0,
            nodes: 1,
            time: start_time.elapsed(),
            pv: vec![mv],
        }
    }

    fn name(&self) -> String {
        "Random".to_string()
    }
}

/// 难度级别
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum DifficultyLevel {
    Beginner,
    Casual,
    Intermediate,
    Advanced,
    Expert,
}

impl DifficultyLevel {
    pub fn get_depth(&self) -> usize {
        match self {
            DifficultyLevel::Beginner => 0,
            DifficultyLevel::Casual => 1,
            DifficultyLevel::Intermediate => 3,
            DifficultyLevel::Advanced => 4,
            DifficultyLevel::Expert => 5,
        }
    }

    pub fn get_config(&self) -> SearchConfig {
        match self {
            DifficultyLevel::Beginner => SearchConfig {
                max_depth: 0,
                max_time_ms: 100,
                ..Default::default()
            },
            DifficultyLevel::Casual => SearchConfig {
                max_depth: 1,
                max_time_ms: 500,
                ..Default::default()
            },
            DifficultyLevel::Intermediate => SearchConfig {
                max_depth: 3,
                max_time_ms: 2000,
                ..Default::default()
            },
            DifficultyLevel::Advanced => SearchConfig {
                max_depth: 4,
                max_time_ms: 5000,
                ..Default::default()
            },
            DifficultyLevel::Expert => SearchConfig {
                max_depth: 5,
                max_time_ms: 10000,
                ..Default::default()
            },
        }
    }
}

/// 创建指定难度的搜索引擎
pub fn create_engine(difficulty: DifficultyLevel) -> Box<dyn SearchEngine> {
    match difficulty {
        DifficultyLevel::Beginner => Box::new(RandomEngine::new()),
        _ => Box::new(AlphaBetaEngine::new(difficulty.get_depth())),
    }
}
