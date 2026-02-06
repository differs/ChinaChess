//! 象棋局面模块
//! 包含局面状态、游戏历史和胜负判定

use super::board::Board;
use super::errors::ChessError;
use super::piece::Piece;
use super::r#move::Move;
use super::{Side, BOARD_HEIGHT, BOARD_WIDTH};
use std::fmt;

/// 游戏结果
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum GameResult {
    RedWin,
    BlackWin,
    Draw(DrawReason),
}

/// 和棋原因
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum DrawReason {
    MutualAgreement,
    ThreefoldRepetition,
    FiftyMoveRule,
    InsufficientMaterial,
    Stalemate,
}

/// 游戏状态
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum GameStatus {
    Playing,
    Check(Side),
    Checkmate(Side),
    Draw(DrawReason),
}

/// 局面状态
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Position {
    /// 棋盘状态
    pub board: Board,
    /// 走棋历史
    pub move_history: Vec<Move>,
    /// 半回合计数
    pub halfmove_clock: usize,
    /// 回合数
    pub fullmove_number: usize,
    /// 游戏结果
    pub result: Option<GameResult>,
    /// 游戏状态
    pub status: GameStatus,
}

impl Position {
    /// 创建新局面
    pub fn new() -> Self {
        let board = Board::new();
        Position {
            board,
            move_history: Vec::new(),
            halfmove_clock: 0,
            fullmove_number: 1,
            result: None,
            status: GameStatus::Playing,
        }
    }

    /// 从棋盘创建局面
    pub fn from_board(board: Board) -> Self {
        Position {
            board,
            move_history: Vec::new(),
            halfmove_clock: 0,
            fullmove_number: 1,
            result: None,
            status: GameStatus::Playing,
        }
    }

    /// 执行走法
    pub fn make_move(&mut self, mv: Move) -> Result<(), ChessError> {
        if self.result.is_some() {
            return Err(ChessError::GameOver);
        }

        let captured_piece = self.board.piece_at(mv.to_x, mv.to_y);
        let moving_piece = self.board.piece_at(mv.from_x, mv.from_y);

        let new_board = self.board.make_move(&mv)?;

        if captured_piece.is_empty() && !matches!(moving_piece, Piece::RedPawn | Piece::BlackPawn) {
            self.halfmove_clock += 1;
        } else {
            self.halfmove_clock = 0;
        }

        if self.board.side_to_move() == Side::Red {
            self.fullmove_number += 1;
        }

        self.move_history.push(mv);
        self.board = new_board;

        self.check_game_state();

        Ok(())
    }

    /// 撤销最后一步
    pub fn undo_move(&mut self) -> Option<Move> {
        if let Some(last_move) = self.move_history.pop() {
            self.halfmove_clock = self.halfmove_clock.saturating_sub(1);
            if self.board.side_to_move() == Side::Black {
                self.fullmove_number = self.fullmove_number.saturating_sub(1);
            }
            self.status = GameStatus::Playing;
            self.result = None;
            return Some(last_move);
        }
        None
    }

    /// 检查游戏状态
    fn check_game_state(&mut self) {
        let side_to_move = self.board.side_to_move();

        if self.board.is_in_check(side_to_move) {
            let moves =
                super::move_gen::MoveGenerator::generate_legal_moves(&self.board, side_to_move);

            if moves.is_empty() {
                let winner = side_to_move.opposite();
                self.result = Some(match winner {
                    Side::Red => GameResult::RedWin,
                    Side::Black => GameResult::BlackWin,
                });
                self.status = GameStatus::Checkmate(winner);
            } else {
                self.status = GameStatus::Check(side_to_move);
            }
        } else {
            let moves =
                super::move_gen::MoveGenerator::generate_legal_moves(&self.board, side_to_move);

            if moves.is_empty() {
                let winner = side_to_move.opposite();
                self.result = Some(match winner {
                    Side::Red => GameResult::RedWin,
                    Side::Black => GameResult::BlackWin,
                });
                self.status = GameStatus::Checkmate(winner);
            } else {
                self.status = GameStatus::Playing;
            }
        }

        self.check_draw_conditions();
    }

    /// 检查和棋条件
    fn check_draw_conditions(&mut self) {
        if self.halfmove_clock >= super::MAX_HALFMOVES_NO_CAPTURE {
            self.result = Some(GameResult::Draw(DrawReason::FiftyMoveRule));
            self.status = GameStatus::Draw(DrawReason::FiftyMoveRule);
        } else if self.has_insufficient_material() {
            self.result = Some(GameResult::Draw(DrawReason::InsufficientMaterial));
            self.status = GameStatus::Draw(DrawReason::InsufficientMaterial);
        }
    }

    /// 检查是否子力不足无法取胜
    fn has_insufficient_material(&self) -> bool {
        let red_pieces = self.board.pieces_count(Side::Red);
        let black_pieces = self.board.pieces_count(Side::Black);

        if red_pieces == 1 && black_pieces == 1 {
            return true;
        }

        false
    }

    /// 检查游戏是否结束
    pub fn is_game_over(&self) -> bool {
        self.result.is_some()
    }

    /// 获取游戏结果
    pub fn get_result(&self) -> Option<GameResult> {
        self.result
    }

    /// 获取游戏状态
    pub fn get_status(&self) -> GameStatus {
        self.status
    }

    /// 获取当前走棋方
    pub fn side_to_move(&self) -> Side {
        self.board.side_to_move()
    }

    /// 获取回合数
    pub fn fullmove_number(&self) -> usize {
        self.fullmove_number
    }

    /// 获取当前步数
    pub fn ply(&self) -> usize {
        self.move_history.len()
    }

    /// 获取合法走法
    pub fn get_legal_moves(&self) -> Vec<Move> {
        super::move_gen::MoveGenerator::generate_legal_moves(&self.board, self.board.side_to_move())
    }

    /// 提议和棋
    pub fn propose_draw(&mut self) {
        self.result = Some(GameResult::Draw(DrawReason::MutualAgreement));
        self.status = GameStatus::Draw(DrawReason::MutualAgreement);
    }

    /// 认输
    pub fn resign(&mut self) {
        let winner = self.board.side_to_move().opposite();
        self.result = Some(match winner {
            Side::Red => GameResult::RedWin,
            Side::Black => GameResult::BlackWin,
        });
    }
}

impl Default for Position {
    fn default() -> Self {
        Position::new()
    }
}

impl fmt::Display for Position {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        writeln!(f, "回合: {}", self.fullmove_number)?;
        writeln!(
            f,
            "走棋方: {}",
            match self.board.side_to_move() {
                Side::Red => "红方",
                Side::Black => "黑方",
            }
        )?;
        writeln!(f, "半回合计数: {}", self.halfmove_clock)?;
        writeln!(f, "{}", self.board)
    }
}
