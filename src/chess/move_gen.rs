//! 象棋走法生成器
//! 生成所有合法走法，支持各种规则验证

use super::board::Board;
use super::errors::InvalidMoveReason;
use super::piece::Piece;
use super::r#move::Move;
use super::Side;
use super::{has_crossed_river, is_in_palace, is_valid_coord, BOARD_HEIGHT, BOARD_WIDTH};

/// 走法生成器
pub struct MoveGenerator;

impl MoveGenerator {
    /// 生成所有伪合法走法（不考虑将军）
    pub fn generate_moves(board: &Board, side: Side) -> Vec<Move> {
        let mut moves = Vec::with_capacity(60);
        for y in 0..BOARD_HEIGHT {
            for x in 0..BOARD_WIDTH {
                if board.piece_at(x, y).side() == Some(side) {
                    Self::generate_piece_moves(board, x, y, &mut moves);
                }
            }
        }
        moves
    }

    /// 生成特定棋子的所有合法走法
    pub fn generate_moves_from(board: &Board, x: usize, y: usize) -> Vec<Move> {
        let mut moves = Vec::new();
        Self::generate_piece_moves(board, x, y, &mut moves);
        moves
    }

    /// 生成单个棋子的所有伪合法走法
    fn generate_piece_moves(board: &Board, x: usize, y: usize, moves: &mut Vec<Move>) {
        let piece = board.piece_at(x, y);
        let side = piece.side().unwrap();
        let is_red = side == Side::Red;

        match piece {
            Piece::RedKing | Piece::BlackKing => {
                Self::generate_king_moves(board, x, y, is_red, moves)
            }
            Piece::RedAdvisor | Piece::BlackAdvisor => {
                Self::generate_advisor_moves(board, x, y, is_red, moves)
            }
            Piece::RedBishop | Piece::BlackBishop => {
                Self::generate_bishop_moves(board, x, y, is_red, moves)
            }
            Piece::RedKnight | Piece::BlackKnight => {
                Self::generate_knight_moves(board, x, y, side, moves)
            }
            Piece::RedRook | Piece::BlackRook => {
                Self::generate_rook_moves(board, x, y, side, moves)
            }
            Piece::RedCannon | Piece::BlackCannon => {
                Self::generate_cannon_moves(board, x, y, side, moves)
            }
            Piece::RedPawn | Piece::BlackPawn => {
                Self::generate_pawn_moves(board, x, y, is_red, moves)
            }
            _ => {}
        }
    }

    /// 生成将/帅的走法
    fn generate_king_moves(board: &Board, x: usize, y: usize, is_red: bool, moves: &mut Vec<Move>) {
        let palace = if is_red { 7..=9 } else { 0..=2 };
        if !palace.contains(&y) {
            return;
        }

        for &(dx, dy) in &[(0, -1), (0, 1), (-1, 0), (1, 0)] {
            let nx = x as i32 + dx;
            let ny = y as i32 + dy;

            if !is_valid_coord(nx as usize, ny as usize) {
                continue;
            }
            let nx = nx as usize;
            let ny = ny as usize;

            if !is_in_palace(nx, ny, is_red) {
                continue;
            }

            let target = board.piece_at(nx, ny);
            let can_capture = target.is_empty()
                || (target.side() != Some(Side::Black) && is_red)
                || (target.side() != Some(Side::Red) && !is_red);
            if target.is_empty() || (is_red && target.is_black()) || (!is_red && target.is_red()) {
                moves.push(Move::new(x, y, nx, ny));
            }
        }
    }

    /// 生成士/仕的走法
    fn generate_advisor_moves(
        board: &Board,
        x: usize,
        y: usize,
        is_red: bool,
        moves: &mut Vec<Move>,
    ) {
        let palace = if is_red { 7..=9 } else { 0..=2 };
        if !palace.contains(&y) {
            return;
        }

        for &(dx, dy) in &[(-1, -1), (-1, 1), (1, -1), (1, 1)] {
            let nx = x as i32 + dx;
            let ny = y as i32 + dy;

            if !is_valid_coord(nx as usize, ny as usize) {
                continue;
            }
            let nx = nx as usize;
            let ny = ny as usize;

            if !is_in_palace(nx, ny, is_red) {
                continue;
            }

            let target = board.piece_at(nx, ny);
            if target.is_empty() || (is_red && target.is_black()) || (!is_red && target.is_red()) {
                moves.push(Move::new(x, y, nx, ny));
            }
        }
    }

    /// 生成象/相的走法
    fn generate_bishop_moves(
        board: &Board,
        x: usize,
        y: usize,
        is_red: bool,
        moves: &mut Vec<Move>,
    ) {
        if has_crossed_river(y, is_red) {
            return;
        }

        for &(dx, dy) in &[(-2, -2), (-2, 2), (2, -2), (2, 2)] {
            let nx = x as i32 + dx;
            let ny = y as i32 + dy;

            if !is_valid_coord(nx as usize, ny as usize) {
                continue;
            }
            let nx = nx as usize;
            let ny = ny as usize;

            if has_crossed_river(ny, is_red) {
                continue;
            }

            if Self::is_bishop_blocked(board, x, y, nx, ny) {
                continue;
            }

            let target = board.piece_at(nx, ny);
            if target.is_empty() || (is_red && target.is_black()) || (!is_red && target.is_red()) {
                moves.push(Move::new(x, y, nx, ny));
            }
        }
    }

    fn is_bishop_blocked(board: &Board, x1: usize, y1: usize, x2: usize, y2: usize) -> bool {
        let dx = (x2 as i32 - x1 as i32).signum();
        let dy = (y2 as i32 - y1 as i32).signum();
        let block_x = (x1 as i32 + dx) as usize;
        let block_y = (y1 as i32 + dy) as usize;

        !board.piece_at(block_x, block_y).is_empty()
    }

    /// 生成马/傌的走法
    fn generate_knight_moves(board: &Board, x: usize, y: usize, side: Side, moves: &mut Vec<Move>) {
        let knight_moves = [
            (-2, -1),
            (-2, 1),
            (-1, -2),
            (-1, 2),
            (1, -2),
            (1, 2),
            (2, -1),
            (2, 1),
        ];

        for &(dx, dy) in &knight_moves {
            let nx = x as i32 + dx;
            let ny = y as i32 + dy;

            if !is_valid_coord(nx as usize, ny as usize) {
                continue;
            }
            let nx = nx as usize;
            let ny = ny as usize;

            if Self::is_knight_blocked(board, x, y, dx, dy) {
                continue;
            }

            let target = board.piece_at(nx, ny);
            if target.is_empty() || target.side() != Some(side) {
                moves.push(Move::new(x, y, nx, ny));
            }
        }
    }

    fn is_knight_blocked(board: &Board, x: usize, y: usize, dx: i32, dy: i32) -> bool {
        let block_x = if dx.abs() == 2 {
            x as i32 + dx.signum()
        } else {
            x as i32
        };
        let block_y = if dy.abs() == 2 {
            y as i32 + dy.signum()
        } else {
            y as i32
        };

        is_valid_coord(block_x as usize, block_y as usize)
            && !board
                .piece_at(block_x as usize, block_y as usize)
                .is_empty()
    }

    /// 生成车/俥的走法
    fn generate_rook_moves(board: &Board, x: usize, y: usize, side: Side, moves: &mut Vec<Move>) {
        for &(dx, dy) in &[(0, -1), (0, 1), (-1, 0), (1, 0)] {
            let mut nx = x as i32;
            let mut ny = y as i32;

            loop {
                nx += dx;
                ny += dy;

                if !is_valid_coord(nx as usize, ny as usize) {
                    break;
                }
                let nx = nx as usize;
                let ny = ny as usize;

                let target = board.piece_at(nx, ny);
                if target.is_empty() {
                    moves.push(Move::new(x, y, nx, ny));
                } else {
                    if target.side() != Some(side) {
                        moves.push(Move::new(x, y, nx, ny));
                    }
                    break;
                }
            }
        }
    }

    /// 生成炮/砲的走法
    fn generate_cannon_moves(board: &Board, x: usize, y: usize, side: Side, moves: &mut Vec<Move>) {
        for &(dx, dy) in &[(0, -1), (0, 1), (-1, 0), (1, 0)] {
            let mut nx = x as i32;
            let mut ny = y as i32;
            let mut jumped = false;

            loop {
                nx += dx;
                ny += dy;

                if !is_valid_coord(nx as usize, ny as usize) {
                    break;
                }
                let nx = nx as usize;
                let ny = ny as usize;

                let target = board.piece_at(nx, ny);

                if !jumped {
                    if target.is_empty() {
                        moves.push(Move::new(x, y, nx, ny));
                    } else {
                        jumped = true;
                    }
                } else {
                    if target.side() != Some(side) {
                        moves.push(Move::new(x, y, nx, ny));
                        break;
                    } else if !target.is_empty() {
                        break;
                    }
                }
            }
        }
    }

    /// 生成兵/卒的走法
    fn generate_pawn_moves(board: &Board, x: usize, y: usize, is_red: bool, moves: &mut Vec<Move>) {
        let forward = if is_red { -1 } else { 1 };
        let ny = y as i32 + forward;

        if is_valid_coord(x, ny as usize) {
            let target = board.piece_at(x, ny as usize);
            let piece = board.piece_at(x, y);
            let side = piece.side().unwrap();
            if target.is_empty() || target.side() != Some(side) {
                moves.push(Move::new(x, y, x, ny as usize));
            }
        }

        if has_crossed_river(y, is_red) {
            for &(dx, _) in &[(-1i32, 0i32), (1i32, 0i32)] {
                let nx = x as i32 + dx;

                if !is_valid_coord(nx as usize, y) {
                    continue;
                }
                let nx = nx as usize;

                let target = board.piece_at(nx, y);
                let piece = board.piece_at(x, y);
                let side = piece.side().unwrap();
                if target.side() != Some(side) {
                    moves.push(Move::new(x, y, nx, y));
                }
            }
        }
    }

    /// 生成所有合法走法（考虑将军）
    pub fn generate_legal_moves(board: &Board, side: Side) -> Vec<Move> {
        let moves = Self::generate_moves(board, side);
        moves
            .into_iter()
            .filter(|m| {
                if let Ok(new_board) = board.make_move(m) {
                    !new_board.is_in_check(side)
                } else {
                    false
                }
            })
            .collect()
    }

    /// 生成吃子走法
    pub fn generate_captures(board: &Board, side: Side) -> Vec<Move> {
        Self::generate_moves(board, side)
            .into_iter()
            .filter(|m| !board.piece_at(m.to_x, m.to_y).is_empty())
            .collect()
    }

    /// 检测将军
    pub fn is_in_check(board: &Board, side: Side) -> bool {
        board.is_in_check(side)
    }

    /// 检测将死
    pub fn is_checkmate(board: &Board, side: Side) -> bool {
        if !board.is_in_check(side) {
            return false;
        }
        Self::generate_legal_moves(board, side).is_empty()
    }

    /// 检测困毙
    pub fn is_stalemate(board: &Board, side: Side) -> bool {
        if board.is_in_check(side) {
            return false;
        }
        Self::generate_legal_moves(board, side).is_empty()
    }
}

/// 走法验证工具
pub struct MoveValidator;

impl MoveValidator {
    /// 验证走法是否合法
    pub fn is_legal(board: &Board, mv: &Move, side: Side) -> bool {
        let legal_moves = MoveGenerator::generate_legal_moves(board, side);
        legal_moves.contains(mv)
    }

    /// 获取走法无效的原因
    pub fn get_invalid_reason(board: &Board, mv: &Move, side: Side) -> Option<InvalidMoveReason> {
        if !is_valid_coord(mv.from_x, mv.from_y) || !is_valid_coord(mv.to_x, mv.to_y) {
            return Some(InvalidMoveReason::BlockedPath);
        }

        let piece = board.piece_at(mv.from_x, mv.from_y);

        if piece.is_empty() {
            return Some(InvalidMoveReason::EmptySource);
        }

        if piece.side() != Some(side) {
            return Some(InvalidMoveReason::WrongTurn);
        }

        let target = board.piece_at(mv.to_x, mv.to_y);

        if !target.is_empty() && target.side() == Some(side) {
            return Some(InvalidMoveReason::OwnPieceCapture);
        }

        if let Err(_e) = board.validate_move(mv) {
            return Some(InvalidMoveReason::IllegalPieceMove);
        }

        None
    }
}
