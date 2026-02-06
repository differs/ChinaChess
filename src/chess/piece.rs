//! 象棋棋子定义
//! 包含棋子类型、阵营、价值和显示

use super::BOARD_HEIGHT;
use super::BOARD_WIDTH;
use std::fmt;
use std::hash::{Hash, Hasher};

/// 棋子阵营
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash)]
pub enum Side {
    Red,   // 红方
    Black, // 黑方
}

impl Side {
    /// 获取前方方向（红方向上，y减小；黑方向下，y增大）
    #[inline]
    pub fn forward_direction(&self) -> i32 {
        match self {
            Side::Red => -1,
            Side::Black => 1,
        }
    }

    /// 获取初始行
    #[inline]
    pub fn initial_rank(&self) -> usize {
        match self {
            Side::Red => BOARD_HEIGHT - 1, // 9
            Side::Black => 0,
        }
    }

    /// 获取河界行
    #[inline]
    pub fn river_row(&self) -> usize {
        match self {
            Side::Red => 5,
            Side::Black => 4,
        }
    }

    /// 获取九宫格行范围
    #[inline]
    pub fn palace_rows(&self) -> std::ops::RangeInclusive<usize> {
        match self {
            Side::Red => 7..=9,
            Side::Black => 0..=2,
        }
    }

    /// 切换阵营
    #[inline]
    pub fn opposite(&self) -> Self {
        match self {
            Side::Red => Side::Black,
            Side::Black => Side::Red,
        }
    }
}

/// 棋子类型
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash)]
pub enum PieceType {
    King,    // 将/帅
    Advisor, // 士/仕
    Bishop,  // 象/相
    Knight,  // 马/傌
    Rook,    // 车/俥
    Cannon,  // 炮/砲
    Pawn,    // 兵/卒
}

/// 棋子定义
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash)]
pub enum Piece {
    RedKing,      // 帅
    RedAdvisor,   // 仕
    RedBishop,    // 相
    RedKnight,    // 马
    RedRook,      // 车
    RedCannon,    // 炮
    RedPawn,      // 兵
    BlackKing,    // 将
    BlackAdvisor, // 士
    BlackBishop,  // 象
    BlackKnight,  // 傌
    BlackRook,    // 俥
    BlackCannon,  // 砲
    BlackPawn,    // 卒
    Empty,
}

impl Piece {
    /// 获取棋子类型
    #[inline]
    pub fn piece_type(&self) -> Option<PieceType> {
        match self {
            Piece::RedKing | Piece::BlackKing => Some(PieceType::King),
            Piece::RedAdvisor | Piece::BlackAdvisor => Some(PieceType::Advisor),
            Piece::RedBishop | Piece::BlackBishop => Some(PieceType::Bishop),
            Piece::RedKnight | Piece::BlackKnight => Some(PieceType::Knight),
            Piece::RedRook | Piece::BlackRook => Some(PieceType::Rook),
            Piece::RedCannon | Piece::BlackCannon => Some(PieceType::Cannon),
            Piece::RedPawn | Piece::BlackPawn => Some(PieceType::Pawn),
            Piece::Empty => None,
        }
    }

    /// 获取阵营
    #[inline]
    pub fn side(&self) -> Option<Side> {
        match self {
            Piece::RedKing
            | Piece::RedAdvisor
            | Piece::RedBishop
            | Piece::RedKnight
            | Piece::RedRook
            | Piece::RedCannon
            | Piece::RedPawn => Some(Side::Red),
            Piece::BlackKing
            | Piece::BlackAdvisor
            | Piece::BlackBishop
            | Piece::BlackKnight
            | Piece::BlackRook
            | Piece::BlackCannon
            | Piece::BlackPawn => Some(Side::Black),
            Piece::Empty => None,
        }
    }

    /// 判断是否为红方
    #[inline]
    pub fn is_red(&self) -> bool {
        matches!(
            self,
            Piece::RedKing
                | Piece::RedAdvisor
                | Piece::RedBishop
                | Piece::RedKnight
                | Piece::RedRook
                | Piece::RedCannon
                | Piece::RedPawn
        )
    }

    /// 判断是否为黑方
    #[inline]
    pub fn is_black(&self) -> bool {
        matches!(
            self,
            Piece::BlackKing
                | Piece::BlackAdvisor
                | Piece::BlackBishop
                | Piece::BlackKnight
                | Piece::BlackRook
                | Piece::BlackCannon
                | Piece::BlackPawn
        )
    }

    /// 判断是否为空
    #[inline]
    pub fn is_empty(&self) -> bool {
        *self == Piece::Empty
    }

    /// 判断是否为指定阵营
    #[inline]
    pub fn is_side(&self, side: Side) -> bool {
        match (self.side(), side) {
            (Some(s), other) if s == other => true,
            _ => false,
        }
    }

    /// 获取棋子价值
    pub fn value(&self) -> i32 {
        match self {
            Piece::RedRook | Piece::BlackRook => 1000,
            Piece::RedCannon | Piece::BlackCannon => 500,
            Piece::RedKnight | Piece::BlackKnight => 400,
            Piece::RedBishop | Piece::BlackBishop => 200,
            Piece::RedAdvisor | Piece::BlackAdvisor => 200,
            Piece::RedPawn | Piece::BlackPawn => 100,
            Piece::RedKing | Piece::BlackKing => 10000,
            Piece::Empty => 0,
        }
    }

    /// 判断棋子是否能过河
    pub fn can_cross_river(&self) -> bool {
        match self {
            Piece::RedBishop | Piece::BlackBishop => false,
            Piece::RedPawn | Piece::BlackPawn => false, // 过河前不能过河
            _ => true,
        }
    }

    /// 判断棋子是否在九宫格内活动
    pub fn must_stay_in_palace(&self) -> bool {
        matches!(
            self,
            Piece::RedKing | Piece::BlackKing | Piece::RedAdvisor | Piece::BlackAdvisor
        )
    }

    /// 判断棋子是否有过河限制
    pub fn has_river_restriction(&self) -> bool {
        matches!(
            self,
            Piece::RedBishop | Piece::BlackBishop | Piece::RedPawn | Piece::BlackPawn
        )
    }
}

impl Default for Piece {
    fn default() -> Self {
        Piece::Empty
    }
}

impl fmt::Display for Piece {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            Piece::RedKing => write!(f, "帅"),
            Piece::RedAdvisor => write!(f, "仕"),
            Piece::RedBishop => write!(f, "相"),
            Piece::RedKnight => write!(f, "马"),
            Piece::RedRook => write!(f, "车"),
            Piece::RedCannon => write!(f, "炮"),
            Piece::RedPawn => write!(f, "兵"),
            Piece::BlackKing => write!(f, "将"),
            Piece::BlackAdvisor => write!(f, "士"),
            Piece::BlackBishop => write!(f, "象"),
            Piece::BlackKnight => write!(f, "傌"),
            Piece::BlackRook => write!(f, "俥"),
            Piece::BlackCannon => write!(f, "砲"),
            Piece::BlackPawn => write!(f, "卒"),
            Piece::Empty => write!(f, "  "),
        }
    }
}

/// 棋子显示样式（用于国际化）
#[derive(Debug, Clone)]
pub struct PieceDisplay {
    pub red_king: &'static str,
    pub red_advisor: &'static str,
    pub red_bishop: &'static str,
    pub red_knight: &'static str,
    pub red_rook: &'static str,
    pub red_cannon: &'static str,
    pub red_pawn: &'static str,
    pub black_king: &'static str,
    pub black_advisor: &'static str,
    pub black_bishop: &'static str,
    pub black_knight: &'static str,
    pub black_rook: &'static str,
    pub black_cannon: &'static str,
    pub black_pawn: &'static str,
}

impl PieceDisplay {
    /// 中文传统样式
    pub const CHINESE_TRADITIONAL: Self = Self {
        red_king: "帅",
        red_advisor: "仕",
        red_bishop: "相",
        red_knight: "马",
        red_rook: "车",
        red_cannon: "炮",
        red_pawn: "兵",
        black_king: "将",
        black_advisor: "士",
        black_bishop: "象",
        black_knight: "傌",
        black_rook: "俥",
        black_cannon: "砲",
        black_pawn: "卒",
    };

    /// 英文样式
    pub const ENGLISH: Self = Self {
        red_king: "K",
        red_advisor: "A",
        red_bishop: "B",
        red_knight: "N",
        red_rook: "R",
        red_cannon: "C",
        red_pawn: "P",
        black_king: "k",
        black_advisor: "a",
        black_bishop: "b",
        black_knight: "n",
        black_rook: "r",
        black_cannon: "c",
        black_pawn: "p",
    };

    /// 获取棋子的显示字符
    pub fn get_char(&self, piece: Piece) -> &'static str {
        match piece {
            Piece::RedKing => self.red_king,
            Piece::RedAdvisor => self.red_advisor,
            Piece::RedBishop => self.red_bishop,
            Piece::RedKnight => self.red_knight,
            Piece::RedRook => self.red_rook,
            Piece::RedCannon => self.red_cannon,
            Piece::RedPawn => self.red_pawn,
            Piece::BlackKing => self.black_king,
            Piece::BlackAdvisor => self.black_advisor,
            Piece::BlackBishop => self.black_bishop,
            Piece::BlackKnight => self.black_knight,
            Piece::BlackRook => self.black_rook,
            Piece::BlackCannon => self.black_cannon,
            Piece::BlackPawn => self.black_pawn,
            Piece::Empty => " ",
        }
    }
}

/// FEN字符到棋子的映射
impl Piece {
    /// 从FEN字符解析棋子
    pub fn from_fen_char(c: char) -> Result<Self, String> {
        match c {
            'K' => Ok(Piece::RedKing),
            'A' => Ok(Piece::RedAdvisor),
            'B' => Ok(Piece::RedBishop),
            'N' => Ok(Piece::RedKnight),
            'R' => Ok(Piece::RedRook),
            'C' => Ok(Piece::RedCannon),
            'P' => Ok(Piece::RedPawn),
            'k' => Ok(Piece::BlackKing),
            'a' => Ok(Piece::BlackAdvisor),
            'b' => Ok(Piece::BlackBishop),
            'n' => Ok(Piece::BlackKnight),
            'r' => Ok(Piece::BlackRook),
            'c' => Ok(Piece::BlackCannon),
            'p' => Ok(Piece::BlackPawn),
            '1'..='9' | '/' => Ok(Piece::Empty), // 数字表示空位，/是行分隔符
            _ => Err(format!("未知的FEN字符: {}", c)),
        }
    }

    /// 转换为FEN字符
    pub fn to_fen_char(&self) -> char {
        match self {
            Piece::RedKing => 'K',
            Piece::RedAdvisor => 'A',
            Piece::RedBishop => 'B',
            Piece::RedKnight => 'N',
            Piece::RedRook => 'R',
            Piece::RedCannon => 'C',
            Piece::RedPawn => 'P',
            Piece::BlackKing => 'k',
            Piece::BlackAdvisor => 'a',
            Piece::BlackBishop => 'b',
            Piece::BlackKnight => 'n',
            Piece::BlackRook => 'r',
            Piece::BlackCannon => 'c',
            Piece::BlackPawn => 'p',
            Piece::Empty => ' ',
        }
    }
}
