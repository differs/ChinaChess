//! 象棋引擎核心错误类型定义

use thiserror::Error;

/// 象棋相关错误类型
#[derive(Debug, Error, Clone, PartialEq, Eq)]
pub enum ChessError {
    /// 非法走法
    #[error("非法走法")]
    InvalidMove { reason: String },

    /// 非法位置
    #[error("非法棋盘位置: {position}")]
    InvalidPosition { position: String, details: String },

    /// FEN格式解析错误
    #[error("FEN解析错误: {0}")]
    FenParseError(String),

    /// 游戏已结束
    #[error("游戏已结束")]
    GameOver,

    /// 引擎错误
    #[error("引擎错误: {message}")]
    EngineError { message: String },

    /// 超时
    #[error("搜索超时")]
    Timeout,

    /// 存储错误
    #[error("存储错误: {reason}")]
    StorageError { reason: String },
}

/// 非法走法原因
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash)]
pub enum InvalidMoveReason {
    WrongTurn,
    EmptySource,
    OwnPieceCapture,
    BlockedPath,
    IllegalPieceMove,
    WouldSelfCheck,
    NotInPalace,
    CannotCrossRiver,
    PawnCannotMoveSideways,
    PawnCannotRetreat,
    BishopEyeBlocked,
    KnightLegBlocked,
    FacingKings,
}

impl InvalidMoveReason {
    /// 获取用户友好的错误消息
    pub fn user_message(&self) -> &'static str {
        match self {
            InvalidMoveReason::WrongTurn => "还没轮到你走棋",
            InvalidMoveReason::EmptySource => "起点没有棋子",
            InvalidMoveReason::OwnPieceCapture => "不能吃己方棋子",
            InvalidMoveReason::BlockedPath => "路径被阻挡",
            InvalidMoveReason::IllegalPieceMove => "这个棋子不能这样走",
            InvalidMoveReason::WouldSelfCheck => "这样走会导致自己的将被将军",
            InvalidMoveReason::NotInPalace => "将/士不能走出九宫格",
            InvalidMoveReason::CannotCrossRiver => "象不能过河",
            InvalidMoveReason::PawnCannotMoveSideways => "过河前兵不能横向移动",
            InvalidMoveReason::PawnCannotRetreat => "兵不能后退",
            InvalidMoveReason::BishopEyeBlocked => "象眼被阻挡，不能走这边",
            InvalidMoveReason::KnightLegBlocked => "马腿被阻挡，不能走这边",
            InvalidMoveReason::FacingKings => "将帅不能直接对面",
        }
    }

    /// 获取详细的规则解释
    pub fn explanation(&self) -> &'static str {
        match self {
            InvalidMoveReason::KnightLegBlocked => {
                "马走日字格，如果第一步方向有棋子阻挡，则不能向斜方向走。\
                 这称为'蹩马腿'。阻挡可以是己方或对方的棋子。"
            }
            InvalidMoveReason::BishopEyeBlocked => {
                "象走田字对角线，中间一格称为'象眼'。\
                 如果象眼有棋子阻挡，象不能走到目标位置。"
            }
            InvalidMoveReason::PawnCannotMoveSideways => {
                "兵在过河前只能向前移动，不能横向移动。\
                 只有过了楚河汉界后，才能向左或向右移动一步。"
            }
            InvalidMoveReason::PawnCannotRetreat => {
                "兵在任何时候都不能后退。\
                 即使过了河可以横走，但仍然不能后退。"
            }
            InvalidMoveReason::NotInPalace => {
                "将/帅和士/仕只能在九宫格内活动。\
                 九宫格是两端3×3的区域，用斜线标出。"
            }
            InvalidMoveReason::CannotCrossRiver => {
                "象是不过河的棋子，只能在己方阵地内活动。\
                 楚河汉界是双方的分界线，象不能越过。"
            }
            _ => self.user_message(),
        }
    }
}

/// 结果类型，用于链式调用
pub type ChessResult<T> = Result<T, ChessError>;
