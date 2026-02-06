//! 象棋走法定义
//! 包含走法结构和记录

use super::piece::Piece;
use super::Side;
use std::fmt;
use std::hash::{Hash, Hasher};

/// 走法结构
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash)]
pub struct Move {
    pub from_x: usize,
    pub from_y: usize,
    pub to_x: usize,
    pub to_y: usize,
    pub move_type: MoveType,
    pub captured_piece: Option<Piece>,
}

impl Move {
    #[inline]
    pub fn new(from_x: usize, from_y: usize, to_x: usize, to_y: usize) -> Self {
        Move {
            from_x,
            from_y,
            to_x,
            to_y,
            move_type: MoveType::Normal,
            captured_piece: None,
        }
    }

    #[inline]
    pub fn with_type(
        from_x: usize,
        from_y: usize,
        to_x: usize,
        to_y: usize,
        move_type: MoveType,
    ) -> Self {
        Move {
            from_x,
            from_y,
            to_x,
            to_y,
            move_type,
            captured_piece: None,
        }
    }

    #[inline]
    pub fn capture(
        from_x: usize,
        from_y: usize,
        to_x: usize,
        to_y: usize,
        captured: Piece,
    ) -> Self {
        Move {
            from_x,
            from_y,
            to_x,
            to_y,
            move_type: MoveType::Capture,
            captured_piece: Some(captured),
        }
    }

    #[inline]
    pub fn from(&self) -> (usize, usize) {
        (self.from_x, self.from_y)
    }

    #[inline]
    pub fn to(&self) -> (usize, usize) {
        (self.to_x, self.to_y)
    }

    #[inline]
    pub fn is_horizontal(&self) -> bool {
        self.from_y == self.to_y
    }

    #[inline]
    pub fn is_vertical(&self) -> bool {
        self.from_x == self.to_x
    }

    #[inline]
    pub fn horizontal_distance(&self) -> usize {
        self.to_x.abs_diff(self.from_x)
    }

    #[inline]
    pub fn vertical_distance(&self) -> usize {
        self.to_y.abs_diff(self.from_y)
    }
}

/// 走法类型
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash)]
pub enum MoveType {
    Normal,
    Capture,
    Check,
    Checkmate,
}

/// 走法记录
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct MoveRecord {
    pub move_number: u16,
    pub ply: u16,
    pub side: Side,
    pub mv: Move,
    pub notation: String,
    pub algebraic: String,
    pub timestamp: std::time::SystemTime,
    pub time_spent: Option<std::time::Duration>,
    pub is_capture: bool,
    pub is_check: bool,
    pub evaluation_before: Option<i32>,
    pub evaluation_after: Option<i32>,
}

impl MoveRecord {
    pub fn new(
        move_number: u16,
        ply: u16,
        side: Side,
        mv: Move,
        notation: String,
        algebraic: String,
        time_spent: Option<std::time::Duration>,
    ) -> Self {
        MoveRecord {
            move_number,
            ply,
            side,
            mv,
            notation,
            algebraic,
            timestamp: std::time::SystemTime::now(),
            time_spent,
            is_capture: mv.captured_piece.is_some(),
            is_check: matches!(mv.move_type, MoveType::Check | MoveType::Checkmate),
            evaluation_before: None,
            evaluation_after: None,
        }
    }

    pub fn evaluation_delta(&self) -> Option<i32> {
        match (self.evaluation_before, self.evaluation_after) {
            (Some(before), Some(after)) => Some(after - before),
            _ => None,
        }
    }

    pub fn is_blunder(&self, threshold: i32) -> bool {
        if let Some(delta) = self.evaluation_delta() {
            delta < -threshold
        } else {
            false
        }
    }

    pub fn is_brilliant(&self, threshold: i32) -> bool {
        if let Some(delta) = self.evaluation_delta() {
            delta > threshold
        } else {
            false
        }
    }
}

/// UCI记谱法转换
impl Move {
    pub fn to_uci(&self) -> String {
        let files = "abcdefghi";
        let ranks = "9876543210";

        let from_file = files.chars().nth(self.from_x).unwrap_or('?');
        let from_rank = ranks.chars().nth(self.from_y).unwrap_or('?');
        let to_file = files.chars().nth(self.to_x).unwrap_or('?');
        let to_rank = ranks.chars().nth(self.to_y).unwrap_or('?');

        format!("{}{}{}{}", from_file, from_rank, to_file, to_rank)
    }

    pub fn from_uci(s: &str) -> Option<Self> {
        if s.len() != 4 {
            return None;
        }

        let files = "abcdefghi";
        let ranks = "9876543210";

        let from_x = files.find(s.chars().nth(0)?)?;
        let from_y = ranks.find(s.chars().nth(1)?)?;
        let to_x = files.find(s.chars().nth(2)?)?;
        let to_y = ranks.find(s.chars().nth(3)?)?;

        Some(Move::new(from_x, from_y, to_x, to_y))
    }

    /// 转换为中文记录法
    pub fn to_chinese_notation(&self, piece: Piece, capture: bool) -> String {
        let piece_char = match piece {
            Piece::RedKing => "帅",
            Piece::RedAdvisor => "仕",
            Piece::RedBishop => "相",
            Piece::RedKnight => "马",
            Piece::RedRook => "车",
            Piece::RedCannon => "炮",
            Piece::RedPawn => "兵",
            Piece::BlackKing => "将",
            Piece::BlackAdvisor => "士",
            Piece::BlackBishop => "象",
            Piece::BlackKnight => "马",
            Piece::BlackRook => "车",
            Piece::BlackCannon => "炮",
            Piece::BlackPawn => "卒",
            Piece::Empty => "",
        };

        let _from_num = (self.from_x + 1).to_string();

        let direction = self.get_direction_string();

        if capture {
            format!("{}{}吃", piece_char, direction)
        } else {
            format!("{}{}", piece_char, direction)
        }
    }

    fn get_direction_string(&self) -> String {
        let dx = self.to_x as i32 - self.from_x as i32;
        let dy = self.to_y as i32 - self.from_y as i32;

        match (dx, dy) {
            (0, -1) => "进一".to_string(),
            (0, 1) => "退一".to_string(),
            (0, n) if n < 0 => format!("进{}", -n as usize),
            (0, n) => format!("退{}", n as usize),
            (n, 0) if n > 0 => format!("平{}", n as usize),
            (n, 0) if n < 0 => format!("平{}", -n as usize),
            _ => format!("{}{}", if dy < 0 { "进" } else { "退" }, dy.abs()),
        }
    }
}

impl fmt::Display for Move {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        let separator = if self.captured_piece.is_some() {
            "x"
        } else {
            "-"
        };
        write!(f, "{}{}", self.to_uci(), separator)
    }
}
