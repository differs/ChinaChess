//! 象棋核心模块
//! 提供象棋引擎的基础数据结构、常量和错误处理

pub mod board;
pub mod errors;
pub mod evaluation;
pub mod r#move;
pub mod move_gen;
pub mod piece;
pub mod position;

// Re-exports
pub use board::Board;
pub use evaluation::{Evaluation, Evaluator, GamePhase};
pub use move_gen::{MoveGenerator, MoveValidator};
pub use piece::{Piece, PieceType, Side};
pub use position::{DrawReason, GameResult, GameStatus, Position};
pub use r#move::{Move, MoveRecord, MoveType};

/// 棋盘常量
pub const BOARD_WIDTH: usize = 9; // 9条竖线
pub const BOARD_HEIGHT: usize = 10; // 10条横线

/// 棋盘区域常量
pub const RED_PALACE_ROWS: std::ops::RangeInclusive<usize> = 7..=9;
pub const BLACK_PALACE_ROWS: std::ops::RangeInclusive<usize> = 0..=2;
pub const PALACE_COLS: std::ops::RangeInclusive<usize> = 3..=5;
pub const RIVER_ROW_RED: usize = 5;
pub const RIVER_ROW_BLACK: usize = 4;

/// 游戏规则常量
pub const MAX_HALFMOVES_NO_CAPTURE: usize = 120;
pub const MAX_REPETITIONS: u8 = 3;
pub const CHECKMATE_SCORE: i32 = 10000;

/// 坐标转换辅助函数
pub fn file_to_x(file: char) -> Option<usize> {
    match file {
        'a' | 'A' => Some(0),
        'b' | 'B' => Some(1),
        'c' | 'C' => Some(2),
        'd' | 'D' => Some(3),
        'e' | 'E' => Some(4),
        'f' | 'F' => Some(5),
        'g' | 'G' => Some(6),
        'h' | 'H' => Some(7),
        'i' | 'I' => Some(8),
        _ => None,
    }
}

pub fn x_to_file(x: usize) -> char {
    let files = "abcdefghi";
    files.chars().nth(x).unwrap_or('?')
}

pub fn rank_to_y(rank: char) -> Option<usize> {
    match rank {
        '0'..='9' => {
            let n = rank.to_digit(10).unwrap() as usize;
            if n <= 9 {
                Some(9 - n)
            } else {
                None
            }
        }
        _ => None,
    }
}

pub fn y_to_rank(y: usize) -> char {
    let ranks = "9876543210";
    ranks.chars().nth(y).unwrap_or('?')
}

#[inline]
pub fn is_valid_coord(x: usize, y: usize) -> bool {
    x < BOARD_WIDTH && y < BOARD_HEIGHT
}

#[inline]
pub fn is_in_palace(x: usize, y: usize, is_red: bool) -> bool {
    let rows = if is_red {
        RED_PALACE_ROWS
    } else {
        BLACK_PALACE_ROWS
    };
    rows.contains(&y) && PALACE_COLS.contains(&x)
}

#[inline]
pub fn has_crossed_river(y: usize, is_red: bool) -> bool {
    if is_red {
        y <= RIVER_ROW_RED - 1
    } else {
        y >= RIVER_ROW_BLACK + 1
    }
}
