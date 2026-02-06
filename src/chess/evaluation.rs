//! 象棋局面评估器

use super::board::Board;
use super::piece::{Piece, PieceType, Side};
use super::{has_crossed_river, is_valid_coord, BOARD_HEIGHT, BOARD_WIDTH};

/// 评估结果
#[derive(Debug, Clone, Copy)]
pub struct Evaluation {
    pub raw_score: i32,
    pub winning_chance: f32,
    pub confidence: f32,
    pub depth: u8,
    pub game_phase: GamePhase,
    pub material_score: i32,
    pub position_score: i32,
    pub mobility_score: i32,
    pub king_safety_score: i32,
    pub threat_score: i32,
    pub pawn_score: i32,
}

impl Evaluation {
    pub fn new(
        raw_score: i32,
        depth: u8,
        game_phase: GamePhase,
        material_score: i32,
        position_score: i32,
        mobility_score: i32,
        king_safety_score: i32,
        threat_score: i32,
        pawn_score: i32,
    ) -> Self {
        let winning_chance = Self::sigmoid(raw_score as f32);
        let confidence = Self::calculate_confidence(raw_score, depth, game_phase);

        Evaluation {
            raw_score,
            winning_chance,
            confidence,
            depth,
            game_phase,
            material_score,
            position_score,
            mobility_score,
            king_safety_score,
            threat_score,
            pawn_score,
        }
    }

    fn sigmoid(x: f32) -> f32 {
        1.0 / (1.0 + (-x / 1000.0).exp())
    }

    fn calculate_confidence(_score: i32, depth: u8, phase: GamePhase) -> f32 {
        let base_confidence = (depth as f32 / 10.0).min(1.0);
        let phase_factor = match phase {
            GamePhase::Opening => 0.6,
            GamePhase::Middlegame => 0.8,
            GamePhase::Endgame => 0.9,
        };
        base_confidence * phase_factor
    }
}

/// 游戏阶段
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum GamePhase {
    Opening,
    Middlegame,
    Endgame,
}

impl GamePhase {
    pub fn from_piece_count(count: usize) -> Self {
        match count {
            0..=8 => GamePhase::Endgame,
            9..=14 => GamePhase::Middlegame,
            _ => GamePhase::Opening,
        }
    }
}

/// 评估器
pub struct Evaluator;

impl Evaluator {
    pub fn evaluate(board: &Board, depth: u8) -> Evaluation {
        let red_material = Self::total_material(board, Side::Red);
        let black_material = Self::total_material(board, Side::Black);
        let material_score = red_material - black_material;

        let red_position = Self::evaluate_position(board, Side::Red);
        let black_position = Self::evaluate_position(board, Side::Black);
        let position_score = red_position - black_position;

        let mobility =
            Self::evaluate_mobility(board, Side::Red) - Self::evaluate_mobility(board, Side::Black);
        let mobility_score = mobility;

        let king_safety = Self::evaluate_king_safety(board, Side::Red)
            - Self::evaluate_king_safety(board, Side::Black);
        let king_safety_score = king_safety;

        let attack =
            Self::evaluate_attack(board, Side::Red) - Self::evaluate_attack(board, Side::Black);
        let threat_score = attack;

        let pawn_evaluation =
            Self::evaluate_pawns(board, Side::Red) - Self::evaluate_pawns(board, Side::Black);
        let pawn_score = pawn_evaluation;

        let raw_score = material_score
            + position_score * 2
            + mobility_score
            + king_safety_score
            + threat_score
            + pawn_score;

        let game_phase = GamePhase::from_piece_count(
            board.pieces_count(Side::Red) + board.pieces_count(Side::Black),
        );

        Evaluation::new(
            raw_score,
            depth,
            game_phase,
            material_score,
            position_score,
            mobility_score,
            king_safety_score,
            threat_score,
            pawn_score,
        )
    }

    fn total_material(board: &Board, side: Side) -> i32 {
        let mut total = 0;
        for y in 0..BOARD_HEIGHT {
            for x in 0..BOARD_WIDTH {
                if board.piece_at(x, y).side() == Some(side) {
                    total += board.piece_at(x, y).value();
                }
            }
        }
        total
    }

    fn evaluate_position(board: &Board, side: Side) -> i32 {
        let mut score = 0;
        for y in 0..BOARD_HEIGHT {
            for x in 0..BOARD_WIDTH {
                let piece = board.piece_at(x, y);
                if piece.side() == Some(side) {
                    score += Self::piece_position_value(piece, x, y);
                }
            }
        }
        score
    }

    fn piece_position_value(piece: Piece, x: usize, y: usize) -> i32 {
        let red_y = if piece.is_red() {
            y
        } else {
            BOARD_HEIGHT - 1 - y
        };

        match piece {
            Piece::RedKing | Piece::BlackKing => Self::KING_TABLE[red_y][x] as i32,
            Piece::RedAdvisor | Piece::BlackAdvisor => Self::ADVISOR_TABLE[red_y][x] as i32,
            Piece::RedBishop | Piece::BlackBishop => Self::BISHOP_TABLE[red_y][x] as i32,
            Piece::RedKnight | Piece::BlackKnight => Self::KNIGHT_TABLE[red_y][x] as i32,
            Piece::RedRook | Piece::BlackRook => Self::ROOK_TABLE[red_y][x] as i32,
            Piece::RedCannon | Piece::BlackCannon => Self::CANNON_TABLE[red_y][x] as i32,
            Piece::RedPawn | Piece::BlackPawn => Self::PAWN_TABLE[red_y][x] as i32,
            _ => 0,
        }
    }

    fn evaluate_mobility(board: &Board, side: Side) -> i32 {
        let moves = super::move_gen::MoveGenerator::generate_moves(board, side);
        moves.len() as i32
    }

    fn evaluate_king_safety(board: &Board, side: Side) -> i32 {
        if board.is_in_check(side) {
            return -50;
        }

        let king_pos = board.find_king(side);
        let (king_x, king_y) = match king_pos {
            Some(pos) => pos,
            None => return 0,
        };

        let center_x = 4;
        let mut score = 0;

        let center_dist = (king_x as i32 - center_x as i32).abs();
        if center_dist <= 1 {
            score += 10;
        }

        let directions = [
            (-1, -1),
            (-1, 0),
            (-1, 1),
            (0, -1),
            (0, 1),
            (1, -1),
            (1, 0),
            (1, 1),
        ];

        for (dx, dy) in &directions {
            let nx = king_x as i32 + dx;
            let ny = king_y as i32 + dy;
            if is_valid_coord(nx as usize, ny as usize) {
                if board.piece_at(nx as usize, ny as usize).side() == Some(side) {
                    score += 5;
                }
            }
        }

        score
    }

    fn evaluate_attack(board: &Board, side: Side) -> i32 {
        let mut score = 0;
        let opponent = side.opposite();
        let king_pos = board.find_king(opponent);

        if let Some((kx, ky)) = king_pos {
            for dy in 0..BOARD_HEIGHT {
                for dx in 0..BOARD_WIDTH {
                    if board.piece_at(dx, dy).side() == Some(side) {
                        if Self::can_attack_king(board, dx, dy, kx, ky) {
                            score += 20;
                        }
                    }
                }
            }
        }

        score
    }

    fn can_attack_king(board: &Board, from_x: usize, from_y: usize, kx: usize, ky: usize) -> bool {
        let piece = board.piece_at(from_x, from_y);
        if !piece.is_red() && !piece.is_black() {
            return false;
        }

        let dx = kx as i32 - from_x as i32;
        let dy = ky as i32 - from_y as i32;
        let adx = dx.abs() as usize;
        let ady = dy.abs() as usize;

        match piece {
            Piece::RedRook | Piece::BlackRook => {
                (dx == 0 || dy == 0)
                    && Self::count_blocking(
                        board,
                        from_x,
                        from_y,
                        dx.signum() as usize,
                        dy.signum() as usize,
                    ) == 0
            }
            Piece::RedCannon | Piece::BlackCannon => {
                (dx == 0 || dy == 0)
                    && Self::count_blocking(
                        board,
                        from_x,
                        from_y,
                        dx.signum() as usize,
                        dy.signum() as usize,
                    ) == 1
            }
            Piece::RedKnight | Piece::BlackKnight => {
                (adx == 2 && ady == 1) || (adx == 1 && ady == 2)
            }
            Piece::RedPawn => {
                let side = piece.side().unwrap();
                let is_red = side == Side::Red;
                if is_red && from_y > 5 {
                    adx <= 1 && ady <= 1
                } else {
                    false
                }
            }
            Piece::BlackPawn => {
                let side = piece.side().unwrap();
                let is_red = side == Side::Red;
                if !is_red && from_y < 4 {
                    adx <= 1 && ady <= 1
                } else {
                    false
                }
            }
            _ => false,
        }
    }

    fn count_blocking(board: &Board, x: usize, y: usize, dx: usize, dy: usize) -> usize {
        let mut count = 0;
        let mut cx = x as i32 + dx as i32;
        let mut cy = y as i32 + dy as i32;

        while is_valid_coord(cx as usize, cy as usize) {
            if !board.piece_at(cx as usize, cy as usize).is_empty() {
                count += 1;
            }
            cx += dx as i32;
            cy += dy as i32;
        }
        count
    }

    fn evaluate_pawns(board: &Board, side: Side) -> i32 {
        let mut score = 0;

        for x in 0..BOARD_WIDTH {
            for y in 0..BOARD_HEIGHT {
                let piece = board.piece_at(x, y);
                if piece.side() == Some(side) {
                    match piece {
                        Piece::RedPawn | Piece::BlackPawn => {
                            let is_red = piece.is_red();
                            if has_crossed_river(y, is_red) {
                                score += 50;

                                if Self::is_pawn_road_clear(board, x, y, is_red) {
                                    score += 30;
                                }
                            } else {
                                let home_y = if is_red { 6 } else { 3 };
                                if y == home_y {
                                    score += 10;
                                }
                            }

                            let danger_y = if is_red { 0 } else { 9 };
                            if y == danger_y {
                                score -= 30;
                            }
                        }
                        _ => {}
                    }
                }
            }
        }

        score
    }

    fn is_pawn_road_clear(board: &Board, x: usize, y: usize, is_red: bool) -> bool {
        let forward = if is_red { -1 } else { 1 };
        let mut ny = y as i32;

        loop {
            ny += forward;
            if ny < 0 || ny >= BOARD_HEIGHT as i32 {
                break;
            }
            if !board.piece_at(x, ny as usize).is_empty() {
                return false;
            }
            if ny == 0 || ny == 9 {
                break;
            }
        }
        true
    }

    // 位置评估表
    pub const KING_TABLE: [[i32; BOARD_WIDTH]; BOARD_HEIGHT] = [
        [0, 0, 0, 0, 0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0, 0, 0, 0, 0],
    ];

    pub const ADVISOR_TABLE: [[i32; BOARD_WIDTH]; BOARD_HEIGHT] = [
        [0, 0, 0, 0, 0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0, 0, 0, 0, 0],
        [0, 0, 2, 0, 0, 0, 2, 0, 0],
        [0, 0, 0, 2, 2, 2, 0, 0, 0],
        [0, 0, 0, 0, 0, 0, 0, 0, 0],
    ];

    pub const BISHOP_TABLE: [[i32; BOARD_WIDTH]; BOARD_HEIGHT] = [
        [0, 0, 0, 0, 0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0, 0, 0, 0, 0],
        [0, 0, 2, 0, 0, 0, 2, 0, 0],
        [0, 0, 0, 0, 0, 0, 0, 0, 0],
        [0, 0, 2, 0, 0, 0, 2, 0, 0],
        [0, 0, 0, 0, 0, 0, 0, 0, 0],
    ];

    pub const KNIGHT_TABLE: [[i32; BOARD_WIDTH]; BOARD_HEIGHT] = [
        [1, 1, 1, 1, 1, 1, 1, 1, 1],
        [1, 2, 2, 2, 1, 2, 2, 2, 1],
        [1, 2, 3, 3, 2, 3, 3, 2, 1],
        [1, 2, 3, 4, 3, 4, 3, 2, 1],
        [1, 2, 3, 3, 2, 3, 3, 2, 1],
        [1, 2, 2, 2, 2, 2, 2, 2, 1],
        [1, 1, 2, 2, 1, 2, 2, 1, 1],
        [1, 1, 1, 2, 1, 2, 1, 1, 1],
        [1, 1, 1, 1, 1, 1, 1, 1, 1],
        [0, 1, 1, 1, 0, 1, 1, 1, 0],
    ];

    pub const ROOK_TABLE: [[i32; BOARD_WIDTH]; BOARD_HEIGHT] = [
        [2, 2, 2, 2, 2, 2, 2, 2, 2],
        [2, 3, 3, 3, 3, 3, 3, 3, 2],
        [2, 3, 4, 4, 4, 4, 4, 3, 2],
        [2, 3, 4, 5, 5, 5, 4, 3, 2],
        [2, 3, 4, 5, 5, 5, 4, 3, 2],
        [2, 3, 4, 4, 4, 4, 4, 3, 2],
        [2, 3, 3, 3, 3, 3, 3, 3, 2],
        [2, 2, 2, 2, 2, 2, 2, 2, 2],
        [1, 1, 1, 1, 1, 1, 1, 1, 1],
        [0, 0, 0, 0, 0, 0, 0, 0, 0],
    ];

    pub const CANNON_TABLE: [[i32; BOARD_WIDTH]; BOARD_HEIGHT] = [
        [1, 1, 1, 1, 1, 1, 1, 1, 1],
        [1, 2, 2, 2, 2, 2, 2, 2, 1],
        [1, 2, 3, 3, 3, 3, 3, 2, 1],
        [1, 2, 3, 4, 4, 4, 3, 2, 1],
        [1, 2, 3, 4, 5, 4, 3, 2, 1],
        [1, 2, 3, 4, 4, 4, 3, 2, 1],
        [1, 2, 3, 3, 3, 3, 3, 2, 1],
        [1, 2, 2, 2, 2, 2, 2, 2, 1],
        [1, 1, 1, 1, 1, 1, 1, 1, 1],
        [0, 0, 0, 0, 0, 0, 0, 0, 0],
    ];

    pub const PAWN_TABLE: [[i32; BOARD_WIDTH]; BOARD_HEIGHT] = [
        [0, 0, 0, 0, 0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0, 0, 0, 0, 0],
        [4, 4, 4, 4, 4, 4, 4, 4, 4],
        [5, 5, 5, 5, 5, 5, 5, 5, 5],
        [6, 6, 6, 6, 6, 6, 6, 6, 6],
        [7, 7, 7, 7, 7, 7, 7, 7, 7],
        [8, 8, 8, 8, 8, 8, 8, 8, 8],
    ];
}
