//! UI模块
//! 提供基于iced的图形界面

use crate::chess::{
    Board, GameResult, GameStatus, Move, MoveGenerator, Piece, Position, Side, BOARD_HEIGHT,
    BOARD_WIDTH,
};
use iced::widget::canvas::{self, Cache, Frame, Geometry};
use iced::{Alignment, Button, Canvas, Column, Container, Element, Length, Row, Text};
use std::collections::HashMap;

/// 消息类型
#[derive(Debug, Clone)]
pub enum Message {
    SquareClicked(usize, usize),
    NewGame,
    Undo,
    Resign,
    ProposeDraw,
    EngineMove,
    GotEngineMove(Move),
    Hint,
    SetDifficulty(Difficulty),
    ToggleHint,
}

/// 难度级别
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Difficulty {
    Beginner,
    Casual,
    Intermediate,
    Advanced,
    Expert,
}

/// 游戏状态
#[derive(Debug, Clone)]
pub struct GameState {
    pub board: Board,
    pub position: Position,
    pub selected_square: Option<(usize, usize)>,
    pub legal_moves: Vec<Move>,
    pub game_history: Vec<Board>,
    pub engine_thinking: bool,
    pub difficulty: Difficulty,
    pub show_hint: bool,
    pub last_hint: Option<Move>,
}

impl GameState {
    pub fn new() -> Self {
        let board = Board::new();
        let position = Position::from_board(board.clone());

        GameState {
            board,
            position,
            selected_square: None,
            legal_moves: Vec::new(),
            game_history: Vec::new(),
            engine_thinking: false,
            difficulty: Difficulty::Intermediate,
            show_hint: false,
            last_hint: None,
        }
    }

    pub fn handle_click(&mut self, x: usize, y: usize) {
        if self.engine_thinking {
            return;
        }

        if self.position.is_game_over() {
            return;
        }

        if let Some((sx, sy)) = self.selected_square {
            let clicked_piece = self.board.piece_at(x, y);
            let side = self.board.piece_at(sx, sy).side().unwrap();

            if clicked_piece.is_empty() || clicked_piece.side() == Some(side.opposite()) {
                let legal_move = Move::new(sx, sy, x, y);
                if self.legal_moves.contains(&legal_move) {
                    self.make_move(legal_move);
                    return;
                }
            }

            if clicked_piece.side() == Some(side) {
                self.selected_square = Some((x, y));
                self.legal_moves = self.get_legal_moves_for_piece(x, y);
                return;
            }
        } else {
            let piece = self.board.piece_at(x, y);
            if piece.side() == Some(self.board.side_to_move()) {
                self.selected_square = Some((x, y));
                self.legal_moves = self.get_legal_moves_for_piece(x, y);
            }
        }
    }

    fn make_move(&mut self, m: Move) {
        self.game_history.push(self.board);
        let _ = self.position.make_move(m);
        self.board = self.position.board.clone();
        self.selected_square = None;
        self.legal_moves = Vec::new();

        if self.position.is_game_over() {
            self.selected_square = None;
            self.legal_moves = Vec::new();
        }
    }

    fn get_legal_moves_for_piece(&self, x: usize, y: usize) -> Vec<Move> {
        let moves = MoveGenerator::generate_moves(&self.board, self.board.side_to_move());
        moves
            .into_iter()
            .filter(|m| m.from_x == x && m.from_y == y)
            .collect()
    }

    pub fn undo(&mut self) {
        if let Some(prev_board) = self.game_history.pop() {
            self.board = prev_board;
            self.position = Position::from_board(self.board.clone());
            self.selected_square = None;
            self.legal_moves = Vec::new();
        }
    }

    pub fn resign(&mut self) {
        self.position.resign();
    }

    pub fn get_hint(&self) -> Option<Move> {
        if self.position.is_game_over() {
            return None;
        }

        let moves = self.position.get_legal_moves();
        if moves.is_empty() {
            return None;
        }

        Some(moves[0])
    }

    pub fn get_game_message(&self) -> String {
        match self.position.get_result() {
            Some(GameResult::RedWin) => "红方获胜！".to_string(),
            Some(GameResult::BlackWin) => "黑方获胜！".to_string(),
            Some(GameResult::Draw(_)) => "和棋".to_string(),
            None => match self.position.get_status() {
                GameStatus::Check(_) => "将军！".to_string(),
                GameStatus::Checkmate(_) => "将死！".to_string(),
                GameStatus::Draw(_) => "和棋".to_string(),
                GameStatus::Playing => {
                    if self.board.side_to_move() == Side::Red {
                        "红方走棋"
                    } else {
                        "黑方走棋"
                    }
                }
            },
        }
    }

    pub fn get_material_balance(&self) -> String {
        let red_material = self.board.material_value(Side::Red);
        let black_material = self.board.material_value(Side::Black);
        let balance = red_material - black_material;

        if balance > 0 {
            format!("红方优势 +{}", balance)
        } else if balance < 0 {
            format!("黑方优势 +{}", -balance)
        } else {
            "局面均势".to_string()
        }
    }
}

/// 棋盘绘制
#[derive(Default)]
pub struct ChessBoard {
    cache: Cache,
}

impl ChessBoard {
    pub fn new() -> Self {
        ChessBoard {
            cache: Cache::default(),
        }
    }

    pub fn view<'a>(&'a self, state: &'a GameState) -> Element<'a, Message> {
        let board_canvas = Canvas::new(ChessBoardRenderer { state })
            .width(Length::Fill)
            .height(Length::Fill)
            .on_click(Message::SquareClicked);

        Container::new(board_canvas)
            .width(Length::Fixed(540.0))
            .height(Length::Fixed(600.0))
            .center_x()
            .into()
    }
}

/// 棋盘渲染器
struct ChessBoardRenderer<'a> {
    state: &'a GameState,
}

impl<'a> canvas::Program<Message> for ChessBoardRenderer<'a> {
    type State = ();

    fn draw(
        &self,
        _state: &Self::State,
        bounds: iced::Rectangle,
        _cursor: iced::Point,
    ) -> Vec<Geometry> {
        let mut frame = Frame::new(bounds.size());
        let cell_width = bounds.width / BOARD_WIDTH as f32;
        let cell_height = bounds.height / BOARD_HEIGHT as f32;

        for y in 0..BOARD_HEIGHT {
            for x in 0..BOARD_WIDTH {
                let rect = iced::Rectangle {
                    x: x as f32 * cell_width,
                    y: y as f32 * cell_height,
                    width: cell_width,
                    height: cell_height,
                };

                let is_selected = self.state.selected_square == Some((x, y));
                let is_legal_move = self
                    .state
                    .legal_moves
                    .iter()
                    .any(|m| m.to_x == x && m.to_y == y);

                let color = if is_selected {
                    iced::Color::from_rgb(1.0, 0.8, 0.2)
                } else if (x + y) % 2 == 0 {
                    iced::Color::from_rgb(0.85, 0.85, 0.75)
                } else {
                    iced::Color::from_rgb(0.55, 0.65, 0.45)
                };

                frame.fill_rectangle(rect, color);

                if is_legal_move {
                    frame.fill_circle(
                        iced::Point {
                            x: rect.x + rect.width / 2.0,
                            y: rect.y + rect.height / 2.0,
                        },
                        rect.width.min(rect.height) * 0.15,
                        iced::Color::from_rgb(0.8, 0.4, 0.2),
                    );
                }

                if let Some(hint) = &self.state.last_hint {
                    if hint.from_x == x && hint.from_y == y {
                        frame.stroke_circle(
                            iced::Point {
                                x: rect.x + rect.width / 2.0,
                                y: rect.y + rect.height / 2.0,
                            },
                            rect.width.min(rect.height) * 0.4,
                            iced::Color::from_rgb(0.2, 0.6, 0.2),
                            2.0,
                        );
                    }
                }
            }
        }

        let river_y = bounds.height * 0.5;
        let river_line = iced::Line {
            start: iced::Point { x: 0.0, y: river_y },
            end: iced::Point {
                x: bounds.width,
                y: river_y,
            },
        };
        frame.stroke_line(river_line, iced::Color::from_rgb(0.3, 0.3, 0.3), 1.0);

        for y in 0..BOARD_HEIGHT {
            for x in 0..BOARD_WIDTH {
                let rect = iced::Rectangle {
                    x: x as f32 * cell_width,
                    y: y as f32 * cell_height,
                    width: cell_width,
                    height: cell_height,
                };

                let piece = self.state.board.piece_at(x, y);
                if !piece.is_empty() {
                    let center = iced::Point {
                        x: rect.x + rect.width / 2.0,
                        y: rect.y + rect.height / 2.0,
                    };

                    frame.fill_circle(
                        center,
                        rect.width.min(rect.height) * 0.4,
                        iced::Color::WHITE,
                    );
                    frame.stroke_circle(
                        center,
                        rect.width.min(rect.height) * 0.4,
                        iced::Color::from_rgb(0.3, 0.3, 0.3),
                        1.0,
                    );

                    let text = match piece {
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

                    let color = if piece.is_red() {
                        iced::Color::from_rgb(0.8, 0.1, 0.1)
                    } else {
                        iced::Color::from_rgb(0.1, 0.1, 0.1)
                    };

                    frame.fill_text(canvas::Text {
                        content: text.to_string(),
                        position: center,
                        size: rect.width.min(rect.height) * 0.5,
                        color,
                        font: iced::Font::Default,
                        horizontal_alignment: iced::Horizontal::Center,
                        vertical_alignment: iced::Vertical::Center,
                        ..canvas::Text::default()
                    });
                }
            }
        }

        vec![frame.into_geometry()]
    }
}

#[derive(Default)]
pub struct ChinaChessUI {
    state: GameState,
}

impl ChinaChessUI {
    pub fn new() -> Self {
        ChinaChessUI::default()
    }

    pub fn view(&self) -> Element<Message> {
        let board = ChessBoard::new().view(&self.state);

        let game_message = Text::new(self.state.get_game_message())
            .size(24)
            .color(iced::Color::from_rgb(0.8, 0.0, 0.0));

        let material_balance = Text::new(self.state.get_material_balance())
            .size(16)
            .color(iced::Color::from_rgb(0.3, 0.3, 0.3));

        let controls = Row::new()
            .spacing(10)
            .push(Button::new(Text::new("新局")).on_press(Message::NewGame))
            .push(Button::new(Text::new("悔棋")).on_press(Message::Undo))
            .push(Button::new(Text::new("认输")).on_press(Message::Resign))
            .push(Button::new(Text::new("求和")).on_press(Message::ProposeDraw))
            .push(Button::new(Text::new("提示")).on_press(Message::Hint));

        let difficulty_row = Row::new()
            .spacing(5)
            .push(Text::new("难度: ").size(14))
            .push(
                Button::new(Text::new("入门"))
                    .on_press(Message::SetDifficulty(Difficulty::Beginner)),
            )
            .push(
                Button::new(Text::new("初级")).on_press(Message::SetDifficulty(Difficulty::Casual)),
            )
            .push(
                Button::new(Text::new("中级"))
                    .on_press(Message::SetDifficulty(Difficulty::Intermediate)),
            )
            .push(
                Button::new(Text::new("高级"))
                    .on_press(Message::SetDifficulty(Difficulty::Advanced)),
            );

        let status_info = Row::new()
            .spacing(20)
            .push(material_balance)
            .push(difficulty_row);

        Column::new()
            .spacing(20)
            .padding(20)
            .align_items(Alignment::Center)
            .push(game_message)
            .push(board)
            .push(status_info)
            .push(controls)
            .into()
    }

    pub fn update(&mut self, message: Message) {
        match message {
            Message::SquareClicked(x, y) => {
                self.state.handle_click(x, y);
            }
            Message::NewGame => {
                self.state = GameState::new();
            }
            Message::Undo => {
                self.state.undo();
            }
            Message::Resign => {
                self.state.resign();
            }
            Message::ProposeDraw => {
                self.state.position.propose_draw();
            }
            Message::EngineMove => {
                self.state.engine_thinking = true;
            }
            Message::GotEngineMove(m) => {
                self.state.make_move(m);
                self.state.engine_thinking = false;
            }
            Message::Hint => {
                self.state.last_hint = self.state.get_hint();
            }
            Message::SetDifficulty(difficulty) => {
                self.state.difficulty = difficulty;
            }
            Message::ToggleHint => {
                self.state.show_hint = !self.state.show_hint;
            }
        }
    }
}
