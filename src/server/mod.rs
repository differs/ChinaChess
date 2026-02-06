//! WebSocket 游戏服务器模块
//! 提供与中国象棋AI前端完全对齐的WebSocket接口

#[cfg(feature = "server")]
mod server_impl {
    use tokio::net::{TcpListener, TcpStream};
    use tokio_tungstenite::{accept_async, tungstenite::protocol::Message};
    use futures_util::{StreamExt, SinkExt};
    use serde::{Serialize, Deserialize};
    use std::sync::{Arc, Mutex};
    use std::time::Instant;
    use uuid::Uuid;
    use crate::chess::{Position, Move, Board, Evaluator, Side, move_gen::MoveGenerator};
    use crate::search::{SearchEngine, AlphaBetaEngine, SearchConfig};

    // ==================== 客户端消息定义 ====================

    #[derive(Debug, Clone, Deserialize)]
    #[serde(tag = "type")]
    pub enum ClientMessage {
        #[serde(rename = "createGame")]
        CreateGame {
            difficulty: Option<String>,
            #[serde(default)]
            mode: Option<String>,
            #[serde(default)]
            time_control: Option<TimeControlMsg>,
            #[serde(default)]
            handicap: Option<String>,
        },

        #[serde(rename = "makeMove")]
        MakeMove {
            from: String,
            to: String,
        },

        #[serde(rename = "requestAI")]
        RequestAI {
            #[serde(default)]
            depth: Option<u8>,
            #[serde(default)]
            time_limit: Option<u64>,
        },

        #[serde(rename = "requestEvaluation")]
        RequestEvaluation,

        #[serde(rename = "requestLegalMoves")]
        RequestLegalMoves {
            square: String,
        },

        #[serde(rename = "undoMove")]
        UndoMove {
            #[serde(default)]
            steps: u32,
        },

        #[serde(rename = "resign")]
        Resign,

        #[serde(rename = "offerDraw")]
        OfferDraw,

        #[serde(rename = "getGameState")]
        GetGameState,
    }

    #[derive(Debug, Clone, Deserialize, Serialize)]
    pub struct TimeControlMsg {
        pub initial_time: u64,
        pub increment: u64,
        #[serde(default)]
        pub byoyomi_periods: Option<u32>,
        #[serde(default)]
        pub byoyomi_time: Option<u64>,
    }

    // ==================== 服务端消息定义 ====================

    #[derive(Debug, Clone, Serialize)]
    #[serde(tag = "type")]
    pub enum ServerMessage {
        #[serde(rename = "gameState")]
        GameState {
            game_id: String,
            fen: String,
            side_to_move: String,
            last_move: Option<MoveInfo>,
            history: Vec<MoveRecord>,
            in_check: bool,
            is_checkmate: bool,
            is_draw: bool,
            game_status: String,
            red_time: Option<u64>,
            black_time: Option<u64>,
            evaluation: Option<EvaluationInfo>,
        },

        #[serde(rename = "aiMove")]
        AiMove {
            game_id: String,
            move_info: MoveInfo,
            evaluation: EvaluationInfo,
            principal_variation: Vec<String>,
            nodes: u64,
            time_ms: u64,
        },

        #[serde(rename = "evaluation")]
        Evaluation {
            evaluation: EvaluationInfo,
        },

        #[serde(rename = "legalMoves")]
        LegalMoves {
            square: String,
            moves: Vec<String>,
        },

        #[serde(rename = "gameEvent")]
        GameEvent {
            event_type: String,
            message: String,
            details: Option<serde_json::Value>,
        },

        #[serde(rename = "error")]
        Error {
            code: String,
            message: String,
        },

        #[serde(rename = "ack")]
        Ack {
            request_id: String,
            success: bool,
            error: Option<String>,
        },
    }

    #[derive(Debug, Clone, Serialize, Deserialize)]
    #[serde(rename_all = "camelCase")]
    pub struct MoveInfo {
        from: String,
        to: String,
        #[serde(default)]
        notation: String,
        #[serde(default)]
        is_capture: bool,
    }

    #[derive(Debug, Clone, Serialize, Deserialize)]
    #[serde(rename_all = "camelCase")]
    pub struct MoveRecord {
        notation: String,
        from: String,
        to: String,
        #[serde(default)]
        time_spent: u64,
        #[serde(default)]
        evaluation_before: Option<f32>,
        #[serde(default)]
        evaluation_after: Option<f32>,
        #[serde(default)]
        quality: Option<String>,
    }

    #[derive(Debug, Clone, Serialize, Deserialize)]
    pub struct EvaluationInfo {
        raw_score: f32,
        winning_chance: f32,
        #[serde(default)]
        material_score: f32,
        #[serde(default)]
        position_score: f32,
        #[serde(default)]
        mobility_score: f32,
        #[serde(default)]
        king_safety_score: f32,
        depth: u8,
        #[serde(default)]
        nodes: u64,
    }

    // ==================== 游戏会话状态 ====================

    pub struct GameSession {
        pub id: String,
        pub position: Position,
        pub move_history: Vec<MoveRecord>,
        pub difficulty: u8,
        pub time_control: Option<TimeControlMsg>,
        pub red_time_used: u64,
        pub black_time_used: u64,
        pub game_started: bool,
        pub game_result: Option<String>,
        pub consecutive_no_capture: u32,
        pub total_moves_without_capture: u32,
    }

    impl GameSession {
        pub fn new(id: String) -> Self {
            GameSession {
                id,
                position: Position::new(),
                move_history: Vec::new(),
                difficulty: 5,
                time_control: None,
                red_time_used: 0,
                black_time_used: 0,
                game_started: false,
                game_result: None,
                consecutive_no_capture: 0,
                total_moves_without_capture: 0,
            }
        }

        pub fn side_to_move_str(&self) -> String {
            if self.position.side_to_move() == Side::Red {
                "red".to_string()
            } else {
                "black".to_string()
            }
        }

        pub fn is_in_check(&self) -> bool {
            match self.position.get_status() {
                crate::chess::GameStatus::Check(_) => true,
                _ => false,
            }
        }
    }

    // ==================== 游戏服务器 ====================

    pub struct GameServer {
        pub sessions: Arc<Mutex<Vec<Arc<Mutex<GameSession>>>>>,
    }

    impl GameServer {
        pub fn new() -> Self {
            GameServer {
                sessions: Arc::new(Mutex::new(Vec::new())),
            }
        }

        pub async fn run(&self, addr: &str) -> Result<(), Box<dyn std::error::Error>> {
            let listener = TcpListener::bind(addr).await?;
            println!("🎮 中国象棋AI WebSocket 服务器启动");
            println!("   地址: {}", addr);
            println!("   按 Ctrl+C 停止\n");

            while let Ok((stream, _)) = listener.accept().await {
                let sessions = self.sessions.clone();
                tokio::spawn(handle_connection(stream, sessions));
            }

            Ok(())
        }
    }

    async fn handle_connection(
        stream: TcpStream,
        sessions: Arc<Mutex<Vec<Arc<Mutex<GameSession>>>>>,
    ) {
        let addr = match stream.peer_addr() {
            Ok(a) => a.to_string(),
            Err(_) => "unknown".to_string(),
        };
        println!("🔗 新连接: {}", addr);

        let ws_stream = match accept_async(stream).await {
            Ok(ws) => ws,
            Err(e) => {
                println!("❌ WebSocket握手失败: {}", e);
                return;
            }
        };
        let (sender, receiver) = ws_stream.split();

        // 为每个连接创建独立会话
        let session_id = Uuid::new_v4().to_string();
        let session = Arc::new(Mutex::new(GameSession::new(session_id.clone())));
        {
            let mut sessions = sessions.lock().unwrap();
            sessions.push(session.clone());
        }

        let mut request_id_counter = 0u64;

        let mut sender = sender;
        let mut receiver = receiver;

        while let Some(msg) = receiver.next().await {
            match msg {
                Ok(Message::Text(text)) => {
                    println!("📨 收到消息: {}", text);
                    request_id_counter += 1;
                    let request_id = format!("{}-{}", session_id, request_id_counter);

                    let response = process_message(&session, &text, &request_id).await;
                    if let Some(resp_str) = response {
                        println!("📤 发送响应: {}", resp_str);
                        if sender.send(Message::Text(resp_str)).await.is_err() {
                            break;
                        }
                    }
                }
                Ok(Message::Binary(_)) => {
                    let error = serde_json::to_string(&ServerMessage::Error {
                        code: "INVALID_MESSAGE_TYPE".to_string(),
                        message: "Binary messages not supported".to_string(),
                    }).unwrap();
                    let _ = sender.send(Message::Text(error)).await;
                }
                Err(e) => {
                    println!("❌ 连接 {} 错误: {}", addr, e);
                    break;
                }
                _ => break,
            }
        }

        // 清理会话
        {
            let mut sessions = sessions.lock().unwrap();
            sessions.retain(|s| s.lock().unwrap().id != session_id);
        }
        println!("🔌 连接断开: {}", addr);
    }

    async fn process_message(
        session: &Arc<Mutex<GameSession>>,
        text: &str,
        request_id: &str,
    ) -> Option<String> {
        let message: Result<ClientMessage, _> = serde_json::from_str(text);

        match message {
            Ok(msg) => {
                let response = process_client_message(session, msg, request_id).await;
                Some(response)
            }
            Err(e) => {
                Some(serde_json::to_string(&ServerMessage::Error {
                    code: "PARSE_ERROR".to_string(),
                    message: format!("消息解析失败: {}", e),
                }).unwrap())
            }
        }
    }

    async fn process_client_message(
        session: &Arc<Mutex<GameSession>>,
        message: ClientMessage,
        _request_id: &str,
    ) -> String {
        let mut s = session.lock().unwrap();

        match message {
            ClientMessage::CreateGame { difficulty, mode: _, time_control, handicap: _ } => {
                // 设置难度
                if let Some(d) = difficulty {
                    s.difficulty = match d.as_str() {
                        "beginner" => 1,
                        "casual" => 3,
                        "intermediate" => 5,
                        "advanced" => 7,
                        "expert" => 10,
                        _ => 5,
                    };
                }

                // 设置时间控制
                s.time_control = time_control;

                // 重置局面
                s.position = Position::new();
                s.move_history.clear();
                s.game_started = true;
                s.game_result = None;
                s.red_time_used = 0;
                s.black_time_used = 0;
                s.consecutive_no_capture = 0;
                s.total_moves_without_capture = 0;

                // 返回游戏状态
                let evaluation = evaluate_position(&s.position, s.difficulty);
                serde_json::to_string(&ServerMessage::GameState {
                    game_id: s.id.clone(),
                    fen: board_to_fen(&s.position),
                    side_to_move: s.side_to_move_str(),
                    last_move: None,
                    history: s.move_history.clone(),
                    in_check: s.is_in_check(),
                    is_checkmate: s.position.get_result().is_some(),
                    is_draw: false,
                    game_status: "playing".to_string(),
                    red_time: s.time_control.as_ref().map(|tc| tc.initial_time.saturating_sub(s.red_time_used)),
                    black_time: s.time_control.as_ref().map(|tc| tc.initial_time.saturating_sub(s.black_time_used)),
                    evaluation: Some(evaluation),
                }).unwrap()
            }

            ClientMessage::MakeMove { from, to } => {
                if !s.game_started {
                    return serde_json::to_string(&ServerMessage::Error {
                        code: "GAME_NOT_STARTED".to_string(),
                        message: "游戏尚未开始".to_string(),
                    }).unwrap();
                }

                let uci = format!("{}{}", from, to);
                if let Some(m) = Move::from_uci(&uci) {
                    let legal_moves = s.position.get_legal_moves();
                    if legal_moves.contains(&m) {
                        // 获取走子前评估
                        let eval_before = evaluate_position(&s.position, s.difficulty);

                        // 执行走子
                        s.position.make_move(m);

                        // 记录历史
                        let piece_at_dest = s.position.board.piece_at(m.to_x, m.to_y);
                        let is_capture = !piece_at_dest.is_empty();

                        if is_capture {
                            s.consecutive_no_capture = 0;
                        } else {
                            s.consecutive_no_capture += 1;
                        }
                        s.total_moves_without_capture += 1;

                        let eval_after = evaluate_position(&s.position, s.difficulty);
                        let quality = calculate_move_quality(eval_before.raw_score, eval_after.raw_score);

                        s.move_history.push(MoveRecord {
                            notation: uci.clone(),
                            from: from.clone(),
                            to: to.clone(),
                            time_spent: 0,
                            evaluation_before: Some(eval_before.raw_score),
                            evaluation_after: Some(eval_after.raw_score),
                            quality: Some(quality),
                        });

                        // 检查游戏结果
                        let game_result = s.position.get_result();
                        let (is_checkmate, is_draw, status) = match game_result {
                            Some(ref r) => {
                                let status = format!("{:?}", r);
                                let is_checkmate = matches!(r, crate::chess::GameResult::RedWin | crate::chess::GameResult::BlackWin);
                                let is_draw = matches!(r, crate::chess::GameResult::Draw(_));
                                (is_checkmate, is_draw, status)
                            }
                            None => (false, false, "playing".to_string()),
                        };

                        // 检查特殊和棋规则
                        let is_draw = is_draw ||
                            s.consecutive_no_capture >= 60 ||
                            s.total_moves_without_capture >= 100;

                        let final_status = if is_draw && status == "playing" {
                            "draw".to_string()
                        } else {
                            status
                        };

                        let evaluation = evaluate_position(&s.position, s.difficulty);

                        serde_json::to_string(&ServerMessage::GameState {
                            game_id: s.id.clone(),
                            fen: board_to_fen(&s.position),
                            side_to_move: s.side_to_move_str(),
                            last_move: Some(MoveInfo {
                                from,
                                to,
                                notation: uci,
                                is_capture,
                            }),
                            history: s.move_history.clone(),
                            in_check: s.is_in_check(),
                            is_checkmate,
                            is_draw,
                            game_status: final_status,
                            red_time: s.time_control.as_ref().map(|tc| tc.initial_time.saturating_sub(s.red_time_used)),
                            black_time: s.time_control.as_ref().map(|tc| tc.initial_time.saturating_sub(s.black_time_used)),
                            evaluation: Some(evaluation),
                        }).unwrap()
                    } else {
                        serde_json::to_string(&ServerMessage::Error {
                            code: "ILLEGAL_MOVE".to_string(),
                            message: "非法走法".to_string(),
                        }).unwrap()
                    }
                } else {
                    serde_json::to_string(&ServerMessage::Error {
                        code: "INVALID_MOVE_FORMAT".to_string(),
                        message: "无效走法格式".to_string(),
                    }).unwrap()
                }
            }

            ClientMessage::RequestAI { depth, time_limit } => {
                if !s.game_started {
                    return serde_json::to_string(&ServerMessage::Error {
                        code: "GAME_NOT_STARTED".to_string(),
                        message: "游戏尚未开始".to_string(),
                    }).unwrap();
                }

                let search_depth = depth.unwrap_or(s.difficulty as u8) as usize;
                let time_ms = time_limit.unwrap_or(s.difficulty as u64 * 100);

                let start_time = Instant::now();
                let position_clone = s.position.clone();

                // 使用真正的AI引擎
                let engine = AlphaBetaEngine::new(search_depth);
                let config = SearchConfig {
                    max_depth: search_depth,
                    max_time_ms: time_ms as u64,
                    ..Default::default()
                };

                let result = engine.search(&position_clone, config);
                let elapsed = start_time.elapsed();

                if result.best_move.from_x == 0 && result.best_move.from_y == 0 &&
                   result.best_move.to_x == 0 && result.best_move.to_y == 0 {
                    return serde_json::to_string(&ServerMessage::Error {
                        code: "NO_LEGAL_MOVES".to_string(),
                        message: "没有合法走法".to_string(),
                    }).unwrap();
                }

                let from_x_u8 = result.best_move.from_x as u8;
                let from_y_u8 = result.best_move.from_y as u8;
                let to_x_u8 = result.best_move.to_x as u8;
                let to_y_u8 = result.best_move.to_y as u8;

                let from = format!("{}{}", (from_x_u8 + b'a') as char, 10 - from_y_u8);
                let to = format!("{}{}", (to_x_u8 + b'a') as char, 10 - to_y_u8);
                let uci = format!("{}{}", from, to);

                // 执行AI走子
                s.position.make_move(result.best_move);

                let piece_at_dest = s.position.board.piece_at(result.best_move.to_x, result.best_move.to_y);
                let is_capture = !piece_at_dest.is_empty();

                if is_capture {
                    s.consecutive_no_capture = 0;
                } else {
                    s.consecutive_no_capture += 1;
                }
                s.total_moves_without_capture += 1;

                s.move_history.push(MoveRecord {
                    notation: uci.clone(),
                    from: from.clone(),
                    to: to.clone(),
                    time_spent: elapsed.as_millis() as u64,
                    evaluation_before: Some(result.evaluation as f32),
                    evaluation_after: None,
                    quality: Some("ai_move".to_string()),
                });

                let evaluation = EvaluationInfo {
                    raw_score: result.evaluation as f32,
                    winning_chance: result.win_rate() as f32,
                    material_score: 0.0,
                    position_score: 0.0,
                    mobility_score: 0.0,
                    king_safety_score: 0.0,
                    depth: search_depth as u8,
                    nodes: result.nodes,
                };

                let pv: Vec<String> = result.pv.iter()
                    .map(|m| m.to_uci())
                    .collect();

                serde_json::to_string(&ServerMessage::AiMove {
                    game_id: s.id.clone(),
                    move_info: MoveInfo {
                        from,
                        to,
                        notation: uci,
                        is_capture,
                    },
                    evaluation,
                    principal_variation: pv,
                    nodes: result.nodes,
                    time_ms: elapsed.as_millis() as u64,
                }).unwrap()
            }

            ClientMessage::RequestEvaluation => {
                let evaluation = evaluate_position(&s.position, s.difficulty);
                serde_json::to_string(&ServerMessage::Evaluation {
                    evaluation,
                }).unwrap()
            }

            ClientMessage::RequestLegalMoves { square } => {
                // Parse square notation (e.g., "a0" to x, y)
                let files = "abcdefghi";
                let ranks = "9876543210";
                
                let from_x = square.chars().nth(0).and_then(|c| files.find(c)).unwrap_or(0);
                let from_y = square.chars().nth(1).and_then(|c| ranks.find(c)).unwrap_or(0);

                // Generate legal moves for this square
                let moves = MoveGenerator::generate_moves_from(&s.position.board, from_x, from_y);
                
                // Convert to UCI notation
                let move_notations: Vec<String> = moves.iter().map(|m| m.to_uci()).collect();

                serde_json::to_string(&ServerMessage::LegalMoves {
                    square: square.clone(),
                    moves: move_notations,
                }).unwrap()
            }

            ClientMessage::UndoMove { steps } => {
                if !s.game_started {
                    return serde_json::to_string(&ServerMessage::Error {
                        code: "GAME_NOT_STARTED".to_string(),
                        message: "游戏尚未开始".to_string(),
                    }).unwrap();
                }

                for _ in 0..steps.min(s.move_history.len() as u32) {
                    s.position.undo_move();
                    s.move_history.pop();
                    s.consecutive_no_capture = s.consecutive_no_capture.saturating_sub(1);
                    s.total_moves_without_capture = s.total_moves_without_capture.saturating_sub(1);
                }

                let evaluation = evaluate_position(&s.position, s.difficulty);

                serde_json::to_string(&ServerMessage::GameState {
                    game_id: s.id.clone(),
                    fen: board_to_fen(&s.position),
                    side_to_move: s.side_to_move_str(),
                    last_move: s.move_history.last().map(|m| MoveInfo {
                        from: m.from.clone(),
                        to: m.to.clone(),
                        notation: m.notation.clone(),
                        is_capture: false,
                    }),
                    history: s.move_history.clone(),
                    in_check: s.is_in_check(),
                    is_checkmate: s.position.get_result().is_some(),
                    is_draw: false,
                    game_status: "playing".to_string(),
                    red_time: s.time_control.as_ref().map(|tc| tc.initial_time.saturating_sub(s.red_time_used)),
                    black_time: s.time_control.as_ref().map(|tc| tc.initial_time.saturating_sub(s.black_time_used)),
                    evaluation: Some(evaluation),
                }).unwrap()
            }

            ClientMessage::Resign => {
                s.game_started = false;
                let winner = if s.position.side_to_move() == Side::Red { "black" } else { "red" };

                serde_json::to_string(&ServerMessage::GameEvent {
                    event_type: "gameOver".to_string(),
                    message: format!("{} 方认输，{} 方获胜",
                        if s.position.side_to_move() == Side::Red { "红" } else { "黑" },
                        if winner == "red" { "红方" } else { "黑方" }),
                    details: Some(serde_json::json!({
                        "result": "resign",
                        "winner": winner,
                    })),
                }).unwrap()
            }

            ClientMessage::OfferDraw => {
                serde_json::to_string(&ServerMessage::GameEvent {
                    event_type: "drawOffered".to_string(),
                    message: "对方请求和棋".to_string(),
                    details: None,
                }).unwrap()
            }

            ClientMessage::GetGameState => {
                let evaluation = evaluate_position(&s.position, s.difficulty);

                serde_json::to_string(&ServerMessage::GameState {
                    game_id: s.id.clone(),
                    fen: board_to_fen(&s.position),
                    side_to_move: s.side_to_move_str(),
                    last_move: s.move_history.last().map(|m| MoveInfo {
                        from: m.from.clone(),
                        to: m.to.clone(),
                        notation: m.notation.clone(),
                        is_capture: false,
                    }),
                    history: s.move_history.clone(),
                    in_check: s.is_in_check(),
                    is_checkmate: s.position.get_result().is_some(),
                    is_draw: false,
                    game_status: s.position.get_result()
                        .map(|r| format!("{:?}", r))
                        .unwrap_or_else(|| "playing".to_string()),
                    red_time: s.time_control.as_ref().map(|tc| tc.initial_time.saturating_sub(s.red_time_used)),
                    black_time: s.time_control.as_ref().map(|tc| tc.initial_time.saturating_sub(s.black_time_used)),
                    evaluation: Some(evaluation),
                }).unwrap()
            }
        }
    }

    // ==================== 辅助函数 ====================

    fn evaluate_position(position: &Position, difficulty: u8) -> EvaluationInfo {
        let eval = Evaluator::evaluate(&position.board, difficulty as u8);

        EvaluationInfo {
            raw_score: eval.raw_score as f32,
            winning_chance: eval.winning_chance as f32,
            material_score: eval.material_score as f32,
            position_score: eval.position_score as f32,
            mobility_score: eval.mobility_score as f32,
            king_safety_score: eval.king_safety_score as f32,
            depth: difficulty,
            nodes: 0,
        }
    }

    fn calculate_move_quality(before: f32, after: f32) -> String {
        let diff = after - before;
        let positive_is_good_for_red = before > 0.0;
        let improvement = if positive_is_good_for_red { diff > 0.0 } else { diff < 0.0 };

        match diff.abs() {
            d if d < 0.1 => "best".to_string(),
            d if d < 0.3 => "good".to_string(),
            d if d < 0.8 => "acceptable".to_string(),
            d if d < 2.0 => if improvement { "good".to_string() } else { "inaccuracy".to_string() },
            _ => if improvement { "acceptable".to_string() } else { "mistake".to_string() },
        }
    }

    fn board_to_fen(pos: &Position) -> String {
        let mut fen = String::new();
        for y in 0..10 {
            let mut empty = 0;
            for x in 0..9 {
                let piece = pos.board.piece_at(x, y);
                if piece == crate::chess::Piece::Empty {
                    empty += 1;
                } else {
                    if empty > 0 {
                        fen.push_str(&empty.to_string());
                        empty = 0;
                    }
                    fen.push(piece_to_char(piece));
                }
            }
            if empty > 0 {
                fen.push_str(&empty.to_string());
            }
            if y < 9 {
                fen.push('/');
            }
        }
        fen.push(' ');
        fen.push(if pos.side_to_move() == Side::Red { 'w' } else { 'b' });
        fen
    }

    fn piece_to_char(piece: crate::chess::Piece) -> char {
        match piece {
            crate::chess::Piece::RedKing => 'K',
            crate::chess::Piece::RedAdvisor => 'A',
            crate::chess::Piece::RedBishop => 'B',
            crate::chess::Piece::RedKnight => 'N',
            crate::chess::Piece::RedRook => 'R',
            crate::chess::Piece::RedCannon => 'C',
            crate::chess::Piece::RedPawn => 'P',
            crate::chess::Piece::BlackKing => 'k',
            crate::chess::Piece::BlackAdvisor => 'a',
            crate::chess::Piece::BlackBishop => 'b',
            crate::chess::Piece::BlackKnight => 'n',
            crate::chess::Piece::BlackRook => 'r',
            crate::chess::Piece::BlackCannon => 'c',
            crate::chess::Piece::BlackPawn => 'p',
            crate::chess::Piece::Empty => '.',
        }
    }
}

#[cfg(feature = "server")]
pub use server_impl::*;
