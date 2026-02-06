//! 象棋棋盘实现
//! 包含棋盘状态、棋子位置和基础操作

use super::errors::ChessError;
use super::piece::Piece;
use super::r#move::Move;
use super::Side;
use super::{has_crossed_river, is_in_palace, is_valid_coord};
use super::{BOARD_HEIGHT, BOARD_WIDTH};
use std::fmt;

/// 棋盘状态
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct Board {
    /// 棋子布局 [y][x]，从下到上，从左到右
    squares: [[Piece; BOARD_WIDTH]; BOARD_HEIGHT],
    /// 当前走棋方
    side_to_move: Side,
}

impl Board {
    /// 创建新棋盘
    pub fn new() -> Self {
        let mut board = Board {
            squares: [[Piece::Empty; BOARD_WIDTH]; BOARD_HEIGHT],
            side_to_move: Side::Red,
        };
        board.setup_initial_position();
        board
    }

    /// 设置初始布局
    fn setup_initial_position(&mut self) {
        // 黑方棋子 (上方)
        self.squares[0] = [
            Piece::BlackRook,
            Piece::BlackKnight,
            Piece::BlackBishop,
            Piece::BlackAdvisor,
            Piece::BlackKing,
            Piece::BlackAdvisor,
            Piece::BlackBishop,
            Piece::BlackKnight,
            Piece::BlackRook,
        ];
        self.squares[1] = [Piece::Empty; BOARD_WIDTH];
        self.squares[2][1] = Piece::BlackCannon;
        self.squares[2][7] = Piece::BlackCannon;
        self.squares[3] = [Piece::Empty; BOARD_WIDTH];
        self.squares[3][0] = Piece::BlackPawn;
        self.squares[3][2] = Piece::BlackPawn;
        self.squares[3][4] = Piece::BlackPawn;
        self.squares[3][6] = Piece::BlackPawn;
        self.squares[3][8] = Piece::BlackPawn;

        // 红方棋子 (下方)
        self.squares[9] = [
            Piece::RedRook,
            Piece::RedKnight,
            Piece::RedBishop,
            Piece::RedAdvisor,
            Piece::RedKing,
            Piece::RedAdvisor,
            Piece::RedBishop,
            Piece::RedKnight,
            Piece::RedRook,
        ];
        self.squares[8] = [Piece::Empty; BOARD_WIDTH];
        self.squares[7][1] = Piece::RedCannon;
        self.squares[7][7] = Piece::RedCannon;
        self.squares[6] = [Piece::Empty; BOARD_WIDTH];
        self.squares[6][0] = Piece::RedPawn;
        self.squares[6][2] = Piece::RedPawn;
        self.squares[6][4] = Piece::RedPawn;
        self.squares[6][6] = Piece::RedPawn;
        self.squares[6][8] = Piece::RedPawn;
    }

    /// 从FEN格式解析
    pub fn from_fen(fen: &str) -> Result<Self, ChessError> {
        let parts: Vec<&str> = fen.split(' ').collect();
        if parts.len() < 2 {
            return Err(ChessError::FenParseError(
                "FEN格式错误：需要至少两部分".to_string(),
            ));
        }

        let mut board = Board {
            squares: [[Piece::Empty; BOARD_WIDTH]; BOARD_HEIGHT],
            side_to_move: Side::Red,
        };

        let rows: Vec<&str> = parts[0].split('/').collect();
        if rows.len() != BOARD_HEIGHT {
            return Err(ChessError::FenParseError(format!(
                "FEN格式错误：期望{}行，实际{}行",
                BOARD_HEIGHT,
                rows.len()
            )));
        }

        for (y, row) in rows.iter().enumerate() {
            let mut x = 0;
            for c in row.chars() {
                if x >= BOARD_WIDTH {
                    return Err(ChessError::FenParseError(format!(
                        "FEN格式错误：第{}行超出边界",
                        y
                    )));
                }

                if c.is_ascii_digit() {
                    let count = c.to_digit(10).unwrap() as usize;
                    for _ in 0..count {
                        if x < BOARD_WIDTH {
                            board.squares[y][x] = Piece::Empty;
                            x += 1;
                        }
                    }
                } else {
                    match Piece::from_fen_char(c) {
                        Ok(piece) => {
                            board.squares[y][x] = piece;
                            x += 1;
                        }
                        Err(e) => return Err(ChessError::FenParseError(e)),
                    }
                }
            }
        }

        board.side_to_move = match parts[1] {
            "w" | "W" | "r" => Side::Red,
            "b" | "B" => Side::Black,
            _ => {
                return Err(ChessError::FenParseError(format!(
                    "FEN格式错误：未知的走棋方 '{}'",
                    parts[1]
                )))
            }
        };

        Ok(board)
    }

    /// 转换为FEN格式
    pub fn to_fen(&self) -> String {
        let mut fen = String::new();

        for y in 0..BOARD_HEIGHT {
            let mut empty_count = 0;
            for x in 0..BOARD_WIDTH {
                let piece = self.squares[y][x];
                if piece == Piece::Empty {
                    empty_count += 1;
                } else {
                    if empty_count > 0 {
                        fen.push(char::from_digit(empty_count as u32, 10).unwrap());
                        empty_count = 0;
                    }
                    fen.push(piece.to_fen_char());
                }
            }
            if empty_count > 0 {
                fen.push(char::from_digit(empty_count as u32, 10).unwrap());
            }
            if y < BOARD_HEIGHT - 1 {
                fen.push('/');
            }
        }

        fen.push(' ');
        fen.push(match self.side_to_move {
            Side::Red => 'w',
            Side::Black => 'b',
        });

        fen
    }

    /// 获取棋子
    #[inline]
    pub fn piece_at(&self, x: usize, y: usize) -> Piece {
        if is_valid_coord(x, y) {
            self.squares[y][x]
        } else {
            Piece::Empty
        }
    }

    /// 设置棋子
    #[inline]
    pub fn set_piece(&mut self, x: usize, y: usize, piece: Piece) {
        if is_valid_coord(x, y) {
            self.squares[y][x] = piece;
        }
    }

    /// 获取当前走棋方
    #[inline]
    pub fn side_to_move(&self) -> Side {
        self.side_to_move
    }

    /// 设置走棋方
    #[inline]
    pub fn set_side_to_move(&mut self, side: Side) {
        self.side_to_move = side;
    }

    /// 切换走棋方
    #[inline]
    pub fn toggle_side(&mut self) {
        self.side_to_move = self.side_to_move.opposite();
    }

    /// 执行走法
    pub fn make_move(&self, mv: &Move) -> Result<Self, ChessError> {
        let mut new_board = *self;
        let piece = self.squares[mv.from_y][mv.from_x];
        let captured = self.squares[mv.to_y][mv.to_x];

        new_board.squares[mv.from_y][mv.from_x] = Piece::Empty;
        new_board.squares[mv.to_y][mv.to_x] = piece;
        new_board.toggle_side();

        Ok(new_board)
    }

    /// 验证走法是否合法
    pub fn validate_move(&self, mv: &Move) -> Result<(), ChessError> {
        if !is_valid_coord(mv.from_x, mv.from_y) || !is_valid_coord(mv.to_x, mv.to_y) {
            return Err(ChessError::InvalidMove {
                reason: "坐标超出边界".to_string(),
            });
        }

        let piece = self.squares[mv.from_y][mv.from_x];
        let target = self.squares[mv.to_y][mv.to_x];

        if piece == Piece::Empty {
            return Err(ChessError::InvalidMove {
                reason: "起点没有棋子".to_string(),
            });
        }

        if piece.side() != Some(self.side_to_move) {
            return Err(ChessError::InvalidMove {
                reason: "还没轮到你走".to_string(),
            });
        }

        if !target.is_empty() && target.side() == Some(self.side_to_move) {
            return Err(ChessError::InvalidMove {
                reason: "不能吃己方棋子".to_string(),
            });
        }

        self.validate_piece_move(mv, piece)
    }

    /// 验证具体棋子的走法
    fn validate_piece_move(&self, mv: &Move, piece: Piece) -> Result<(), ChessError> {
        let from = (mv.from_x, mv.from_y);
        let to = (mv.to_x, mv.to_y);
        let side = piece.side().unwrap();
        let is_red = side == Side::Red;

        match piece {
            Piece::RedKing | Piece::BlackKing => self.validate_king_move(from, to, is_red),
            Piece::RedAdvisor | Piece::BlackAdvisor => self.validate_advisor_move(from, to, is_red),
            Piece::RedBishop | Piece::BlackBishop => self.validate_bishop_move(from, to, is_red),
            Piece::RedKnight | Piece::BlackKnight => self.validate_knight_move(from, to, is_red),
            Piece::RedRook | Piece::BlackRook => self.validate_rook_move(from, to),
            Piece::RedCannon | Piece::BlackCannon => self.validate_cannon_move(from, to),
            Piece::RedPawn | Piece::BlackPawn => self.validate_pawn_move(from, to, is_red),
            Piece::Empty => Err(ChessError::InvalidMove {
                reason: "起点没有棋子".to_string(),
            }),
        }
    }

    /// 验证将/帅走法
    fn validate_king_move(
        &self,
        from: (usize, usize),
        to: (usize, usize),
        is_red: bool,
    ) -> Result<(), ChessError> {
        if !is_in_palace(to.0, to.1, is_red) || !is_in_palace(from.0, from.1, is_red) {
            return Err(ChessError::InvalidMove {
                reason: "将/士不能走出九宫格".to_string(),
            });
        }

        let dx = to.0.abs_diff(from.0);
        let dy = to.1.abs_diff(from.1);
        if (dx + dy) != 1 {
            return Err(ChessError::InvalidMove {
                reason: "将/帅只能走一格".to_string(),
            });
        }

        Ok(())
    }

    /// 验证士/仕走法
    fn validate_advisor_move(
        &self,
        from: (usize, usize),
        to: (usize, usize),
        is_red: bool,
    ) -> Result<(), ChessError> {
        if !is_in_palace(to.0, to.1, is_red) || !is_in_palace(from.0, from.1, is_red) {
            return Err(ChessError::InvalidMove {
                reason: "士/仕不能走出九宫格".to_string(),
            });
        }

        let dx = to.0.abs_diff(from.0);
        let dy = to.1.abs_diff(from.1);
        if dx != 1 || dy != 1 {
            return Err(ChessError::InvalidMove {
                reason: "士/仕只能走斜线一格".to_string(),
            });
        }

        Ok(())
    }

    /// 验证象/相走法
    fn validate_bishop_move(
        &self,
        from: (usize, usize),
        to: (usize, usize),
        is_red: bool,
    ) -> Result<(), ChessError> {
        if has_crossed_river(to.1, is_red) {
            return Err(ChessError::InvalidMove {
                reason: "象不能过河".to_string(),
            });
        }

        let dx = to.0.abs_diff(from.0);
        let dy = to.1.abs_diff(from.1);
        if dx != 2 || dy != 2 {
            return Err(ChessError::InvalidMove {
                reason: "象走田字对角线两格".to_string(),
            });
        }

        if self.is_bishop_blocked(from.0, from.1, to.0, to.1) {
            return Err(ChessError::InvalidMove {
                reason: "象眼被阻挡".to_string(),
            });
        }

        Ok(())
    }

    /// 验证马/傌走法
    fn validate_knight_move(
        &self,
        from: (usize, usize),
        to: (usize, usize),
        _is_red: bool,
    ) -> Result<(), ChessError> {
        let dx = to.0.abs_diff(from.0);
        let dy = to.1.abs_diff(from.1);

        if !((dx == 2 && dy == 1) || (dx == 1 && dy == 2)) {
            return Err(ChessError::InvalidMove {
                reason: "马走日字格".to_string(),
            });
        }

        if self.is_knight_blocked(from.0, from.1, dx, dy) {
            return Err(ChessError::InvalidMove {
                reason: "马腿被阻挡".to_string(),
            });
        }

        Ok(())
    }

    /// 验证车/俥走法
    fn validate_rook_move(
        &self,
        from: (usize, usize),
        to: (usize, usize),
    ) -> Result<(), ChessError> {
        let dx = to.0.abs_diff(from.0);
        let dy = to.1.abs_diff(from.1);

        if dx != 0 && dy != 0 {
            return Err(ChessError::InvalidMove {
                reason: "车走直线".to_string(),
            });
        }

        if self.count_blocking(from.0, from.1, to.0, to.1) > 0 {
            return Err(ChessError::InvalidMove {
                reason: "路径被阻挡".to_string(),
            });
        }

        Ok(())
    }

    /// 验证炮/砲走法
    fn validate_cannon_move(
        &self,
        from: (usize, usize),
        to: (usize, usize),
    ) -> Result<(), ChessError> {
        let dx = to.0.abs_diff(from.0);
        let dy = to.1.abs_diff(from.1);

        if dx != 0 && dy != 0 {
            return Err(ChessError::InvalidMove {
                reason: "炮走直线".to_string(),
            });
        }

        let blocks = self.count_blocking(from.0, from.1, to.0, to.1);
        let target = self.squares[to.1][to.0];

        if target.is_empty() {
            // 不吃子时不能有阻挡
            if blocks != 0 {
                return Err(ChessError::InvalidMove {
                    reason: "路径被阻挡".to_string(),
                });
            }
        } else {
            // 吃子时需要恰好一个炮架
            if blocks != 1 {
                return Err(ChessError::InvalidMove {
                    reason: "吃子需要炮架".to_string(),
                });
            }
        }

        Ok(())
    }

    /// 验证兵/卒走法
    fn validate_pawn_move(
        &self,
        from: (usize, usize),
        to: (usize, usize),
        is_red: bool,
    ) -> Result<(), ChessError> {
        let forward = if is_red { -1 } else { 1 };
        let dx = to.0 as i32 - from.0 as i32;
        let dy = to.1 as i32 - from.1 as i32;

        let crossed_river = has_crossed_river(from.1, is_red);

        // 检查是否后退
        if is_red && dy > 0 {
            return Err(ChessError::InvalidMove {
                reason: "兵不能后退".to_string(),
            });
        }
        if !is_red && dy < 0 {
            return Err(ChessError::InvalidMove {
                reason: "卒不能后退".to_string(),
            });
        }

        if !crossed_river {
            if dx != 0 {
                return Err(ChessError::InvalidMove {
                    reason: "过河前兵不能横走".to_string(),
                });
            }
            if dy != forward as i32 {
                return Err(ChessError::InvalidMove {
                    reason: "兵只能向前走一格".to_string(),
                });
            }
        } else {
            if dx != 0 && dy != forward as i32 {
                if dx.abs() != 1 || dy != 0 {
                    return Err(ChessError::InvalidMove {
                        reason: "兵横走只能走一格".to_string(),
                    });
                }
            }
        }

        Ok(())
    }

    /// 查找将/帅位置
    pub fn find_king(&self, side: Side) -> Option<(usize, usize)> {
        let king = match side {
            Side::Red => Piece::RedKing,
            Side::Black => Piece::BlackKing,
        };

        for y in 0..BOARD_HEIGHT {
            for x in 0..BOARD_WIDTH {
                if self.squares[y][x] == king {
                    return Some((x, y));
                }
            }
        }
        None
    }

    /// 检测是否被将军
    pub fn is_in_check(&self, side: Side) -> bool {
        let king_pos = match self.find_king(side) {
            Some(pos) => pos,
            None => return false,
        };

        let opponent = side.opposite();

        for y in 0..BOARD_HEIGHT {
            for x in 0..BOARD_WIDTH {
                if self.squares[y][x].side() == Some(opponent) {
                    if self.can_attack(x, y, king_pos.0, king_pos.1) {
                        return true;
                    }
                }
            }
        }
        false
    }

    /// 检测某方是否能攻击指定位置
    pub fn can_attack(&self, from_x: usize, from_y: usize, to_x: usize, to_y: usize) -> bool {
        let piece = self.squares[from_y][from_x];
        if piece == Piece::Empty {
            return false;
        }

        let dx = to_x as i32 - from_x as i32;
        let dy = to_y as i32 - from_y as i32;
        let adx = dx.abs() as usize;
        let ady = dy.abs() as usize;
        let side = piece.side().unwrap();
        let is_red = side == Side::Red;

        match piece {
            Piece::RedRook | Piece::BlackRook => {
                if dx == 0 {
                    self.count_blocking(from_x, from_y, to_x, to_y) == 0
                } else if dy == 0 {
                    self.count_blocking(from_x, from_y, to_x, to_y) == 0
                } else {
                    false
                }
            }
            Piece::RedCannon | Piece::BlackCannon => {
                if dx == 0 {
                    self.count_blocking(from_x, from_y, to_x, to_y) == 1
                } else if dy == 0 {
                    self.count_blocking(from_x, from_y, to_x, to_y) == 1
                } else {
                    false
                }
            }
            Piece::RedKnight | Piece::BlackKnight => {
                if (adx == 2 && ady == 1) || (adx == 1 && ady == 2) {
                    !self.is_knight_blocked(from_x, from_y, adx, ady)
                } else {
                    false
                }
            }
            Piece::RedBishop | Piece::BlackBishop => {
                if adx == 2 && ady == 2 && !has_crossed_river(to_y, is_red) {
                    !self.is_bishop_blocked(from_x, from_y, to_x, to_y)
                } else {
                    false
                }
            }
            Piece::RedAdvisor | Piece::BlackAdvisor => {
                adx == 1 && ady == 1 && is_in_palace(to_x, to_y, is_red)
            }
            Piece::RedPawn => {
                if from_y >= 5 {
                    (dx == 0 && dy == -1) || adx == 1
                } else {
                    dx == 0 && dy == -1
                }
            }
            Piece::BlackPawn => {
                if from_y < 5 {
                    (dx == 0 && dy == 1) || adx == 1
                } else {
                    dx == 0 && dy == 1
                }
            }
            _ => false,
        }
    }

    /// 计算路径上的阻挡棋子数
    fn count_blocking(&self, x1: usize, y1: usize, x2: usize, y2: usize) -> usize {
        let dx = if x2 > x1 {
            1
        } else if x2 < x1 {
            -1
        } else {
            0
        };
        let dy = if y2 > y1 {
            1
        } else if y2 < y1 {
            -1
        } else {
            0
        };

        let mut count = 0;
        let mut cx = x1 as i32 + dx;
        let mut cy = y1 as i32 + dy;

        while (dx != 0 && cx != x2 as i32) || (dy != 0 && cy != y2 as i32) {
            if is_valid_coord(cx as usize, cy as usize) {
                if !self.squares[cy as usize][cx as usize].is_empty() {
                    count += 1;
                }
            }
            cx += dx;
            cy += dy;
        }
        count
    }

    /// 检查马是否被阻挡
    fn is_knight_blocked(&self, x: usize, y: usize, dx: usize, dy: usize) -> bool {
        let block_x = if dx == 2 {
            x as i32 + 1
        } else if dx == 1 {
            x as i32
        } else if dx == 0 {
            x as i32
        } else {
            x as i32 - 1
        };
        let block_y = if dy == 2 {
            y as i32 + 1
        } else if dy == 1 {
            y as i32
        } else if dy == 0 {
            y as i32
        } else {
            y as i32 - 1
        };

        is_valid_coord(block_x as usize, block_y as usize)
            && !self.squares[block_y as usize][block_x as usize].is_empty()
    }

    /// 检查象是否被阻挡
    fn is_bishop_blocked(&self, x1: usize, y1: usize, x2: usize, y2: usize) -> bool {
        let dx = (x2 as i32 - x1 as i32).signum();
        let dy = (y2 as i32 - y1 as i32).signum();
        let block_x = (x1 as i32 + dx) as usize;
        let block_y = (y1 as i32 + dy) as usize;

        is_valid_coord(block_x, block_y) && !self.squares[block_y][block_x].is_empty()
    }

    /// 统计指定阵营的棋子数量
    pub fn pieces_count(&self, side: Side) -> usize {
        let mut count = 0;
        for y in 0..BOARD_HEIGHT {
            for x in 0..BOARD_WIDTH {
                if self.squares[y][x].side() == Some(side) {
                    count += 1;
                }
            }
        }
        count
    }

    /// 计算指定阵营的子力价值
    pub fn material_value(&self, side: Side) -> i32 {
        let mut total = 0;
        for y in 0..BOARD_HEIGHT {
            for x in 0..BOARD_WIDTH {
                if let Some(piece_side) = self.squares[y][x].side() {
                    if piece_side == side {
                        total += self.squares[y][x].value();
                    }
                }
            }
        }
        total
    }
}

impl Default for Board {
    fn default() -> Self {
        Board::new()
    }
}

impl fmt::Display for Board {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        writeln!(f, "   a  b  c  d  e  f  g  h  i")?;
        writeln!(f, "  ┌──┬──┬──┬──┬──┬──┬──┬──┐")?;

        for y in (0..BOARD_HEIGHT).rev() {
            write!(f, "{} │", y + 1)?;
            for x in 0..BOARD_WIDTH {
                write!(f, "{}│", self.squares[y][x])?;
            }
            writeln!(f)?;
            if y > 0 {
                writeln!(f, "  ├──┼──┼──┼──┼──┼──┼──┼──┤")?;
            }
        }
        writeln!(f, "  └──┴──┴──┴──┴──┴──┴──┴──┘")?;
        write!(f, "   a  b  c  d  e  f  g  h  i")
    }
}
