//! 中国象棋AI引擎主程序

mod chess;
mod search;
#[cfg(feature = "ui")]
mod ui;
#[cfg(feature = "server")]
mod server;

use chess::{Board, Evaluation, Evaluator, Move, MoveGenerator, Position, Side};
use search::{create_engine, AlphaBetaEngine, DifficultyLevel, SearchConfig, SearchEngine};
use std::time::Instant;
use structopt::StructOpt;

/// 命令行参数
#[derive(Debug, StructOpt)]
#[structopt(name = "china-chess-ai", about = "中国象棋AI引擎")]
struct Args {
    #[structopt(short, long)]
    ui: bool,

    #[structopt(short, long)]
    bench: bool,

    #[structopt(short = "d", long, default_value = "3")]
    depth: usize,

    #[structopt(short = "l", long, possible_values = &["beginner", "casual", "intermediate", "advanced", "expert"])]
    difficulty: Option<String>,

    #[structopt(short, long)]
    fen: Option<String>,

    #[structopt(short, long)]
    evaluate: bool,

    #[structopt(short, long)]
    moves: bool,

    #[structopt(short, long)]
    server: bool,

    #[structopt(short, long, default_value = "8080")]
    port: u16,
}

fn main() {
    let args = Args::from_args();

    if args.ui {
        #[cfg(feature = "ui")]
        {
            println!("启动图形界面...");
            run_ui();
        }
        #[cfg(not(feature = "ui"))]
        {
            println!("错误：图形界面功能未启用。请使用 --features ui 编译。");
        }
    } else if args.server {
        #[cfg(feature = "server")]
        {
            run_server(args.port);
        }
        #[cfg(not(feature = "server"))]
        {
            println!("错误：服务器功能未启用。请使用 --features server 编译。");
        }
    } else if args.bench {
        run_bench(args.depth);
    } else {
        run_cli(args);
    }
}

#[cfg(feature = "server")]
fn run_server(port: u16) {
    use server::GameServer;

    println!("启动中国象棋AI WebSocket服务器...");
    println!("================================");
    println!();
    println!("服务器配置:");
    println!("  端口: {}", port);
    println!("  地址: ws://localhost:{}", port);
    println!();
    println!("按 Ctrl+C 停止服务器");

    let server = GameServer::new();
    let addr = format!("0.0.0.0:{}", port);

    tokio::runtime::Runtime::new()
        .unwrap()
        .block_on(async {
            if let Err(e) = server.run(&addr).await {
                println!("服务器错误: {}", e);
            }
        });
}

#[cfg(feature = "ui")]
fn run_ui() {
    let _ = iced::application(
        "中国象棋AI",
        ui::ChinaChessUI::update,
        ui::ChinaChessUI::view,
    )
    .run();
}

fn run_cli(args: Args) {
    let board = match &args.fen {
        Some(fen) => match Board::from_fen(fen) {
            Ok(b) => b,
            Err(e) => {
                println!("FEN解析错误: {}", e);
                Board::new()
            }
        },
        None => Board::new(),
    };

    let position = Position::from_board(board.clone());

    println!("中国象棋AI引擎");
    println!("================");
    println!();
    println!("初始局面:");
    println!("{}", board);
    println!();

    if args.evaluate {
        println!("局面评估:");
        let eval = Evaluator::evaluate(&board, 0);
        println!("  子力分: {}", eval.material_score);
        println!("  位置分: {}", eval.position_score);
        println!("  机动性: {}", eval.mobility_score);
        println!("  王安全: {}", eval.king_safety_score);
        println!("  总分: {} (正数红优)", eval.raw_score);
        println!("  胜率: {:.1}%", eval.winning_chance * 100.0);
        println!();
    }

    if args.moves {
        println!("红方合法走法:");
        let red_moves = MoveGenerator::generate_legal_moves(&board, Side::Red);
        for (i, mv) in red_moves.iter().enumerate() {
            let piece = board.piece_at(mv.from_x, mv.from_y);
            let notation = mv.to_chinese_notation(piece, mv.captured_piece.is_some());
            println!("  {}. {}", i + 1, notation);
        }
        println!("  共 {} 步", red_moves.len());
        println!();
    }

    let difficulty = match args.difficulty.as_deref() {
        Some("beginner") => DifficultyLevel::Beginner,
        Some("casual") => DifficultyLevel::Casual,
        Some("intermediate") => DifficultyLevel::Intermediate,
        Some("advanced") => DifficultyLevel::Advanced,
        Some("expert") => DifficultyLevel::Expert,
        _ => DifficultyLevel::Intermediate,
    };

    let engine = create_engine(difficulty);
    let config = difficulty.get_config();

    println!("AI思考中 (难度: {:?})...", difficulty);
    let start = Instant::now();
    let result = engine.search(&position, config);
    let elapsed = start.elapsed();

    println!("最佳走法: {}", result.best_move.to_uci());
    println!("评估分: {}", result.evaluation);
    println!("胜率: {:.1}%", result.win_rate() * 100.0);
    println!("搜索深度: {}", result.depth);
    println!("节点数: {}", result.nodes);
    println!("耗时: {:?}", elapsed);
}

fn run_bench(depth: usize) {
    let test_positions = vec![
        "rnbakabnr/9/1c5c1/p1p1p1p1p/9/9/P1P1P1P1P/1C5C1/9/RNBAKABNR w",
        "r1bak4/4a4/9/p1p1p1p1p/9/9/P1P1P1P1P/9/4A4/R1BAK4 w",
        "4k4/9/9/9/9/9/9/9/9/4K4 w",
    ];

    println!("象棋引擎基准测试");
    println!("================");
    println!();

    println!("AlphaBeta (depth={}):", depth);
    let ab_start = Instant::now();
    let mut total_nodes = 0;
    for fen in &test_positions {
        let board = Board::from_fen(fen).unwrap();
        let engine = AlphaBetaEngine::new(depth);
        let result = engine.search_board(
            &board,
            SearchConfig {
                max_depth: depth,
                ..Default::default()
            },
        );
        total_nodes += result.nodes;
    }
    let ab_elapsed = ab_start.elapsed();
    println!("  总节点数: {}", total_nodes);
    println!("  总耗时: {:?}", ab_elapsed);
    if ab_elapsed.as_secs() > 0 {
        println!("  NPS: {}", total_nodes / ab_elapsed.as_secs() as u64);
    }
    println!();
}

#[cfg(test)]
mod tests {
    use super::*;
    use chess::{Evaluator, Piece, Side};

    #[test]
    fn test_fen_parsing() {
        let fen = "rnbakabnr/9/1c5c1/p1p1p1p1p/9/9/P1P1P1P1P/1C5C1/9/RNBAKABNR w";
        let board = Board::from_fen(fen).unwrap();
        assert_eq!(board.side_to_move(), Side::Red);
        assert_eq!(board.piece_at(0, 0), Piece::BlackRook);
        assert_eq!(board.piece_at(4, 0), Piece::BlackKing);
        assert_eq!(board.piece_at(4, 9), Piece::RedKing);
    }

    #[test]
    fn test_move_generation_initial() {
        let board = Board::new();
        let red_moves = MoveGenerator::generate_legal_moves(&board, Side::Red);
        assert!(!red_moves.is_empty());
    }

    #[test]
    fn test_uci_notation() {
        let m = Move::new(0, 6, 0, 3);
        assert_eq!(m.to_uci(), "a3a6");

        let parsed = Move::from_uci("a3a6").unwrap();
        assert_eq!(parsed.from_x, 0);
        assert_eq!(parsed.from_y, 6);
        assert_eq!(parsed.to_x, 0);
        assert_eq!(parsed.to_y, 3);
    }

    #[test]
    fn test_evaluation() {
        let board = Board::new();
        let eval = Evaluator::evaluate(&board, 0);
        assert!(eval.material_score >= 0); // Equal material in initial position
        assert!(eval.winning_chance >= 0.0 && eval.winning_chance <= 1.0);
    }

    #[test]
    fn test_search_engine() {
        let board = Board::new();
        let position = Position::from_board(board.clone());

        let alpha_beta = AlphaBetaEngine::new(2);
        let result = alpha_beta.search(
            &position,
            SearchConfig {
                max_depth: 2,
                ..Default::default()
            },
        );
        assert!(result.depth >= 2);
    }
}
