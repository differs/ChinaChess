# 中国象棋AI产品化设计文档

## 一、产品概述

### 1.1 产品定位

中国象棋AI是一个面向全年龄段用户的智能象棋学习和对弈平台。核心价值主张：

- **新手友好**：零门槛上手，提供完整的学习路径
- **AI陪练**：提供多个难度等级的AI对手，适应不同水平用户
- **教学辅助**：每步棋都有详细解释，帮助用户理解策略
- **复盘提升**：完整的对局分析和评估功能

### 1.2 目标用户

| 用户群体 | 需求描述 | 解决方案 |
|---------|---------|---------|
| 纯新手 | 完全不会下棋，需要从零学起 | 交互式教学，规则可视化演示 |
| 入门玩家 | 了解基本规则，想提高水平 | AI陪练+实时提示+错误纠正 |
| 进阶玩家 | 有一定基础，想系统提升 | 深度分析+复盘功能+开局库 |
| 象棋爱好者 | 纯粹娱乐消遣 | 多难度AI+好看的UI+残局挑战 |

### 1.3 核心功能清单

```
┌─────────────────────────────────────────────────────────────┐
│                      中国象棋AI平台                          │
├───────────────┬───────────────┬───────────────┬─────────────┤
│   对弈系统     │   教学系统     │   分析系统     │   社区系统   │
├───────────────┼───────────────┼───────────────┼─────────────┤
│ • 人人对弈    │ • 规则教程    │ • 实时评估    │ • 棋谱分享   │
│ • 人机对弈    │ • 走法练习    │ • 胜率预测    │ • 对局记录   │
│ • 难度分级    │ • 残局挑战    │ • 复盘分析    │ • 成就系统   │
│ • 让子对弈    │ • 开局教学    │ • 关键着法    │ • 排行榜     │
│ • 计时模式    │ • 战术讲解    │ • 失误标记    │             │
└───────────────┴───────────────┴───────────────┴─────────────┘
```

## 二、技术架构

### 2.1 系统架构图

```
┌────────────────────────────────────────────────────────────────────┐
│                         前端展示层 (Rust + Iced)                    │
├────────────────────────────────────────────────────────────────────┤
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐             │
│  │ 主界面    │ │ 对弈界面  │ │ 教学界面  │ │ 复盘界面  │             │
│  └──────────┘ └──────────┘ └──────────┘ └──────────┘             │
├────────────────────────────────────────────────────────────────────┤
│                         业务逻辑层                                  │
│  ┌──────────────────────────────────────────────────────────────┐ │
│  │                    GameManager (游戏状态管理)                 │ │
│  ├──────────────┬──────────────┬──────────────┬────────────────┤ │
│  │ MoveValidator│ AIController │ TutorialMgr │ ReviewAnalyzer │ │
│  └──────────────┴──────────────┴──────────────┴────────────────┘ │
├────────────────────────────────────────────────────────────────────┤
│                         核心引擎层                                  │
│  ┌──────────────────────────────────────────────────────────────┐ │
│  │                     ChessEngine (象棋引擎)                    │ │
│  ├──────────────┬──────────────┬──────────────┬────────────────┤ │
│  │ BoardState   │ MoveGenerator│ Evaluator   │ SearchEngine   │ │
│  │ (棋盘状态)   │ (走法生成)   │ (局面评估)   │ (搜索算法)     │ │
│  └──────────────┴──────────────┴──────────────┴────────────────┘ │
│  ┌──────────────────────────────────────────────────────────────┐ │
│  │              NeuralNetwork (可选：神经网络评估)               │ │
│  └──────────────────────────────────────────────────────────────┘ │
├────────────────────────────────────────────────────────────────────┤
│                         数据持久层                                  │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐             │
│  │ 游戏记录  │ │ 棋谱数据库│ │ 用户设置  │ │ 开局库    │             │
│  └──────────┘ └──────────┘ └──────────┘ └──────────┘             │
└────────────────────────────────────────────────────────────────────┘
```

### 2.2 核心模块设计

#### 2.2.1 棋盘状态模块 (BoardState)

```rust
pub struct BoardState {
    pub pieces: [[Piece; 9]; 10],      // 9x10棋盘
    pub side_to_move: Side,            // 当前走棋方
    pub move_history: Vec<MoveRecord>, // 走棋历史
    pub game_status: GameStatus,       // 游戏状态
    pub halfmove_clock: u32,           // 半回合计数（和棋规则）
    pub fullmove_number: u32,          // 回合数
    pub repetition_count: u8,          // 重复局面计数
}

pub enum GameStatus {
    Playing,
    Check,              // 将军
    Checkmate,          // 将死
    Stalemate,          // 困毙
    DrawByRepetition,   // 重复局面和棋
    DrawByFiftyMove,    // 五十回合和棋
    DrawByAgreement,    // 协议和棋
    Resign(winner: Side), // 认输
}
```

#### 2.2.2 走法生成器 (MoveGenerator)

```rust
pub struct MoveGenerator {
    pub move_buffer: Vec<Move>,  // 走法缓存
    pub capture_buffer: Vec<Move>, // 吃子走法缓存
}

impl MoveGenerator {
    /// 生成所有合法走法
    pub fn generate_legal_moves(board: &BoardState, side: Side) -> Vec<Move>;

    /// 生成伪合法走法（用于评估）
    pub fn generate_pseudo_legal_moves(board: &BoardState, side: Side) -> Vec<Move>;

    /// 生成吃子走法
    pub fn generate_captures(board: &BoardState, side: Side) -> Vec<Move>;

    /// 检测将军
    pub fn is_in_check(board: &BoardState, side: Side) -> bool;

    /// 检测将死
    pub fn is_checkmate(board: &BoardState, side: Side) -> bool;

    /// 检测困毙
    pub fn is_stalemate(board: &BoardState, side: Side) -> bool;
}
```

#### 2.2.3 局面评估器 (Evaluator)

```rust
pub struct Evaluator {
    pub piece_values: HashMap<PieceType, i32>,
    pub position_tables: PositionTables,
    pub phase_evaluator: PhaseEvaluator,
}

impl Evaluator {
    pub fn evaluate(board: &BoardState) -> Evaluation {
        // 材料分
        let material = Self::evaluate_material(board);

        // 位置分
        let position = Self::evaluate_position(board);

        // 机动性分
        let mobility = Self::evaluate_mobility(board);

        // 王安全性分
        let king_safety = Self::evaluate_king_safety(board);

        // 威胁分
        let threats = Self::evaluate_threats(board);

        // 兵形分
        let pawn_structure = Self::evaluate_pawn_structure(board);

        Evaluation {
            raw_score: material + position + mobility + king_safety + threats + pawn_structure,
            winning_chance: Self::sigmoid(raw_score),
            principal_variation: Self::calculate_pv(board),
            confidence: Self::calculate_confidence(board),
        }
    }
}

pub struct Evaluation {
    pub raw_score: i32,              // 原始评估分（正数红优，负数黑优）
    pub winning_chance: f32,         // 胜率估算 (0-1)
    pub principal_variation: Vec<Move>, // 主要变例
    pub confidence: f32,             // 评估置信度 (0-1)
    pub game_phase: GamePhase,       // 开局/中局/残局
    pub key_squares: Vec<(usize, usize)>, // 关键据点
    pub threats: Vec<Threat>,        // 当前威胁
}
```

#### 2.2.4 搜索引擎 (SearchEngine)

```rust
pub trait SearchEngine: Send + Sync {
    fn search(&self, position: &BoardState, config: SearchConfig) -> SearchResult;
    fn name(&self) -> String;
    fn config(&self) -> EngineConfig;
}

pub struct SearchConfig {
    pub time_limit: Duration,        // 时间限制
    pub depth_limit: Option<u8>,     // 深度限制
    pub node_limit: Option<u64>,     // 节点限制
    pub search_moves: Vec<Move>,     // 限定搜索走法
    pub ponder: bool,                // 后台思考
}

pub struct SearchResult {
    pub best_move: Move,             // 最佳走法
    pub evaluation: Evaluation,      // 评估结果
    pub depth: u8,                   // 搜索深度
    pub nodes: u64,                  // 搜索节点数
    pub time: Duration,              // 耗时
    pub pv: Vec<Move>,               // 主要变例
    pub analysis: MoveAnalysis,      // 走法分析
}
```

#### 2.2.5 AI控制器 (AIController)

```rust
pub struct AIController {
    pub engine: Box<dyn SearchEngine>,
    pub difficulty: DifficultyLevel,
    pub config: AIConfig,
    pub is_thinking: bool,
    pub current_analysis: Option<SearchResult>,
}

pub enum DifficultyLevel {
    Beginner,       // 随机走法，偶尔走出好棋
    Casual,         // 深度2-3，评估简单
    Intermediate,   // 深度4-5，有策略
    Advanced,       // 深度6-8，计算精准
    Expert,         // 深度10+，接近大师水平
}

pub struct AIConfig {
    pub max_time_ms: u64,            // 最大思考时间
    pub max_depth: u8,               // 最大搜索深度
    pub random_factor: f32,          // 随机因子（降低难度）
    pub reserved_mistake_rate: f32,  // 有意失误率
    pub hint_probability: f32,       // 提示概率
}
```

### 2.3 数据结构设计

#### 2.3.1 棋子定义

```rust
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash)]
pub enum Piece {
    RedKing,       // 帅
    RedAdvisor,    // 仕
    RedBishop,     // 相
    RedKnight,     // 马
    RedRook,       // 车
    RedCannon,     // 炮
    RedPawn,       // 兵
    BlackKing,     // 将
    BlackAdvisor,  // 士
    BlackBishop,   // 象
    BlackKnight,   // 傌
    BlackRook,     // 俥
    BlackCannon,   // 砲
    BlackPawn,     // 卒
    Empty,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum PieceType {
    King,      // 将/帅 价值: 无价
    Advisor,   // 士/仕  价值: 200
    Bishop,    // 象/相  价值: 200
    Knight,    // 马/傌  价值: 400
    Rook,      // 车/俥  价值: 1000
    Cannon,    // 炮/砲  价值: 500
    Pawn,      // 兵/卒  价值: 100
}
```

#### 2.3.2 走法定义

```rust
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash)]
pub struct Move {
    pub from: (usize, usize),      // 起点 (x, y)
    pub to: (usize, usize),        // 终点 (x, y)
    pub move_type: MoveType,
    pub captured_piece: Option<Piece>,
    pub promoted_to: Option<PieceType>,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash)]
pub enum MoveType {
    Normal,           // 普通走法
    Capture,          // 吃子
    Check,            // 将军
    Checkmate,        // 将死
    EnPassant,        // 过河兵吃子（中国象棋无此规则）
    Castling,         // 特殊着法（将军出宫）
    PawnPromotion,    // 兵类升变（中国象棋无此规则）
}
```

#### 2.3.3 走棋记录

```rust
pub struct MoveRecord {
    pub move_number: u16,          // 回合数
    pub side: Side,                // 走棋方
    pub move_obj: Move,            // 走法
    pub notation: String,          // 记录法表示
    pub algebraic_notation: String, // 代数记谱法
    pub timestamp: SystemTime,     // 时间戳
    pub time_spent: Duration,      // 用时
    pub evaluation_before: i32,    // 走前评估
    pub evaluation_after: i32,     // 走后评估
    pub evaluation_delta: i32,     // 评估变化
    pub is_capture: bool,          // 是否吃子
    pub is_check: bool,            // 是否将军
    pub is_blunder: bool,          // 是否漏着
    pub is_brilliant: bool,        // 是否妙着
}
```

## 三、用户界面设计

### 3.1 界面布局

```
┌─────────────────────────────────────────────────────────────────────┐
│  ┌─────────────────────────────────────────────────────────────────┐│
│  │                         标题栏                                   ││
│  │  [中国象棋AI v1.0]                    [设置] [帮助] [关于]       ││
│  └─────────────────────────────────────────────────────────────────┘│
├─────────────────────────────────────────────────────────────────────┤
│  ┌──────────────────────┐  ┌─────────────────────────────────────┐  │
│  │                      │  │                                     │  │
│  │    棋盘显示区域      │  │     信息面板                          ││
│  │                      │  │  ┌─────────────────────────────┐    ││
│  │   ┌──────────────┐   │  │  │ 当前局面评估                │    ││
│  │   │              │   │  │  │ ♟️ 红方优势 +1.2           │    ││
│  │   │              │   │  │  │ 胜率: 红方 65% / 黑方 35%  │    ││
│  │   │              │   │  │  └─────────────────────────────┘    ││
│  │   │              │   │  │  ┌─────────────────────────────┐    ││
│  │   │              │   │  │  │ 走棋记录 (Ply 12)          │    ││
│  │   │              │   │  │  │ 1. 兵三进一  炮2平5        │    ││
│  │   │              │   │  │  │ 2. 马二进三  马8进7        │    ││
│  │   │              │   │  │  │ 3. 车一进二  炮5平4        │    ││
│  │   │              │   │  │  └─────────────────────────────┘    ││
│  │   │              │   │  │  ┌─────────────────────────────┐    ││
│  │   │              │   │  │  │ AI分析                      │    ││
│  │   │              │   │  │  │ 最佳: 车九平六 (+1.5)       │    ││
│  │   │              │   │  │  │ 候选: 马三进五 (+0.8)       │    ││
│  │   │              │   │  │  │ ...                        │    ││
│  │   └──────────────┘   │  │  └─────────────────────────────┘    ││
│  │                      │  │                                     ││
│  └──────────────────────┘  └─────────────────────────────────────┘│
├─────────────────────────────────────────────────────────────────────┤
│  ┌─────────────────────────────────────────────────────────────────┐│
│  │  [新局] [悔棋] [重走] [认输] [求和]    难度: [初级 v]  提示: [✓] ││
│  └─────────────────────────────────────────────────────────────────┘│
└─────────────────────────────────────────────────────────────────────┘
```

### 3.2 棋盘设计规范

#### 3.2.1 棋盘尺寸

```
┌────────────────────────────────────────────────────┐
│                                                    │
│   建议尺寸:                                         │
│   • 最小宽度: 450px (50px/格)                       │
│   • 推荐宽度: 540px (60px/格)                       │
│   • 最佳宽度: 630px (70px/格)                       │
│                                                    │
│   高度 = 宽度 × 10/9 + 边距                         │
│                                                    │
└────────────────────────────────────────────────────┘
```

#### 3.2.2 颜色方案

| 元素 | 浅色主题 | 深色主题 |
|-----|---------|---------|
| 棋盘格1 | #F0D9B5 | #769656 |
| 棋盘格2 | #B58863 | #EEEED2 |
| 选中背景 | #F7F769 | #F7F769 |
| 可走位置 | rgba(0,0,0,0.2) | rgba(255,255,255,0.2) |
| 上一步高亮 | rgba(255,255,0,0.3) | rgba(255,255,0,0.3) |
| 将军标记 | #FF4444 | #FF4444 |
| 红方棋子 | #CC0000 | #CC0000 |
| 黑方棋子 | #000000 | #000000 |

#### 3.2.3 棋子渲染

```rust
pub struct PieceStyle {
    pub radius_ratio: f32,        // 棋子半径/格子尺寸 (0.4)
    pub font_family: String,      // 字体
    pub font_size_ratio: f32,     // 字体大小/格子尺寸 (0.5)
    pub red_color: Color,         // 红方颜色
    pub black_color: Color,       // 黑方颜色
    pub has_shadow: bool,         // 阴影
    pub has_border: bool,         // 边框
}

impl PieceStyle {
    pub const DEFAULT: Self = Self {
        radius_ratio: 0.4,
        font_family: "Noto Serif SC, SimSun, serif".to_string(),
        font_size_ratio: 0.5,
        red_color: Color::from_rgb(0.8, 0.0, 0.0),
        black_color: Color::from_rgb(0.1, 0.1, 0.1),
        has_shadow: true,
        has_border: true,
    };
}
```

### 3.3 交互设计

#### 3.3.1 点击操作

| 操作 | 触发条件 | 响应 |
|-----|---------|-----|
| 选择棋子 | 点击己方棋子 | 显示选中状态 + 可走位置 |
| 移动棋子 | 点击可走位置 | 执行移动 + 检查将军 |
| 取消选择 | 点击己方其他棋子 | 切换选中 + 更新可走位置 |
| 取消选择 | 点击无效位置 | 取消选中 |
| 提示走法 | 右键点击棋子 | 高亮最佳走法 |

#### 3.3.2 键盘快捷键

| 快捷键 | 功能 |
|-------|-----|
| Ctrl+N | 新局 |
| Ctrl+Z | 悔棋 |
| Ctrl+Y | 重做 |
| Ctrl+S | 保存棋局 |
| Ctrl+O | 打开棋局 |
| Space | AI走棋 |
| H | 显示提示 |
| R | 认输 |
| D | 求和 |
| Esc | 取消操作 |

## 四、游戏模式设计

### 4.1 人机对弈模式

#### 4.1.1 难度等级

```
┌─────────────────────────────────────────────────────────────┐
│  难度等级        搜索深度    思考时间    失误率    适合人群  │
├─────────────────────────────────────────────────────────────┤
│  🟢 入门级       1-2层      <1秒      15%      刚学规则   │
│  🟡 初级         3层        1-2秒     8%       了解基本   │
│  🟠 中级         4-5层      2-5秒     3%       有一定基础 │
│  🔴 高级         6-7层      5-10秒    1%       进阶玩家   │
│  ⚫ 大师级       8-10层     10-30秒   0.1%     高手        │
└─────────────────────────────────────────────────────────────┘
```

#### 4.1.2 让子规则

```rust
pub enum Handicap {
    None,                 // 无让子
    OnePawn,              // 让一兵
    TwoPawns,             // 让两兵
    OneKnight,            // 让一马
    OneRook,              // 让一车
    Cannon,               // 让炮
    BishopAdvisor,        // 让象士
    RightMove,            // 让先（红方先走）
    TwoMoves,             // 让两先
}
```

### 4.2 教学模式

#### 4.2.1 互动教程

```
教程流程:
┌─────────┐    ┌─────────┐    ┌─────────┐    ┌─────────┐    ┌─────────┐
│ 介绍    │ -> │ 演示    │ -> │ 练习    │ -> │ 测验    │ -> │ 完成    │
└─────────┘    └─────────┘    └─────────┘    └─────────┘    └─────────┘
```

#### 4.2.2 残局练习

```rust
pub struct EndgamePractice {
    pub puzzle_id: u32,
    pub initial_position: BoardState,
    pub goal: PuzzleGoal,
    pub difficulty: PuzzleDifficulty,
    pub hint: String,
    pub solution: Vec<Move>,
}

pub enum PuzzleGoal {
    CheckmateInN { moves: u8, side: Side },
    ForceDraw,
    WinMaterial,
    PerpetualCheck,
}

pub enum PuzzleDifficulty {
    Easy,      // 简单杀王
    Medium,    // 需要几步计算
    Hard,      // 深度计算
    Master,    // 专家级
}
```

### 4.3 计时模式

```rust
pub struct TimeControl {
    pub initial_time: Duration,      // 初始时间
    pub increment: Duration,         // 每步加时
    pub overtime: TimeControl,       // 读秒配置
    pub byoyomi: Option<Byoyomi>,    // 日本规则读秒
    pub FischerDelay: Option<Duration>, // 菲舍尔延迟
}

pub struct Byoyomi {
    pub periods: u8,                 // 读秒次数
    pub period_time: Duration,       // 每次读秒时间
}
```

## 五、教学功能设计

### 5.1 走法解释系统

```rust
pub struct MoveExplanation {
    pub move_obj: Move,
    pub piece_type: PieceType,
    pub from_square: Square,
    pub to_square: Square,

    // 基础信息
    pub move_type: MoveClassification,
    pub is_capture: bool,
    pub captured_piece: Option<PieceType>,
    pub is_check: bool,
    pub is_threat: bool,

    // 战术分析
    pub tactics: Vec<TacticalElement>,
    pub threats_made: Vec<Threat>,
    pub threats_faced: Vec<Threat>,

    // 策略分析
    pub strategy: MoveStrategy,
    pub opening_move: Option<OpeningMove>,
    pub endgame_move: Option<EndgameCategory>,

    // AI评估
    pub evaluation_before: i32,
    pub evaluation_after: i32,
    pub evaluation_delta: i32,
    pub ai_suggestion: AiSuggestion,
}

pub enum MoveClassification {
    Developing,      // 发展性着法
    Attacking,       // 攻击性着法
    Defensive,       // 防御性着法
    Tactical,        // 战术性着法
    Positional,      // 局面性着法
    KingSafety,      // 王安全性着法
    PawnAdvance,     // 推进兵卒
    Exchange,        // 兑换子力
    Sacrifice,       // 弃子
    Mistake,         // 失误
    Blunder,         // 漏着
}

pub enum AiSuggestion {
    BestMove,         // 最佳走法
    GoodMove,         // 好棋
    Acceptable,       // 可接受
    Inaccuracy,       // 不精确
    Mistake,          // 失误
    Blunder,          // 漏着
    OnlyMove,         // 唯一解
}
```

### 5.2 实时提示系统

```rust
pub struct HintSystem {
    pub enabled: bool,
    pub auto_show_best: bool,
    pub show_threats: bool,
    pub show_legal_moves: bool,
    pub show_warnings: bool,
    pub hint_level: HintLevel,
}

pub enum HintLevel {
    None,           // 无提示
    Minimal,        // 仅最佳走法
    Moderate,       // 最佳走法 + 简要解释
    Detailed,       // 完整分析
    Tutorial,       // 教学模式（每步详解）
}

impl HintSystem {
    pub fn show_hint(&self, board: &BoardState) -> Hint {
        match self.hint_level {
            HintLevel::None => Hint::empty(),
            HintLevel::Minimal => self.get_best_move_hint(board),
            HintLevel::Moderate => self.get_moderate_hint(board),
            HintLevel::Detailed => self.get_detailed_hint(board),
            HintLevel::Tutorial => self.get_tutorial_hint(board),
        }
    }
}
```

### 5.3 错误检测与纠正

```rust
pub struct MistakeDetector {
    pub blunder_threshold: i32,      // 漏着阈值（评估分下降）
    pub mistake_threshold: i32,      // 失误阈值
    pub check_threshold: i32,        // 将军阈值
}

impl MistakeDetector {
    pub fn analyze_move(&self, move_obj: &Move, context: &AnalysisContext) -> MoveAnalysis {
        let delta = context.evaluation_after - context.evaluation_before;

        let classification = if delta < -self.blunder_threshold {
            MoveQuality::Blunder
        } else if delta < -self.mistake_threshold {
            MoveQuality::Mistake
        } else if delta < -50 {
            MoveQuality::Inaccuracy
        } else if delta > 300 {
            MoveQuality::Brilliant
        } else if delta > 100 {
            MoveQuality::Good
        } else {
            MoveQuality::Best
        };

        MoveAnalysis {
            quality: classification,
            evaluation_drop: delta,
            better_alternatives: self.find_better_moves(context),
            missed_tactic: self.detect_missed_tactic(context),
            suggestion: self.generate_suggestion(classification),
        }
    }
}
```

## 六、数据存储设计

### 6.1 游戏记录格式

```json
{
  "game_id": "uuid-v4",
  "date": "2024-01-15T20:30:00Z",
  "game_type": "human_vs_ai",
  "difficulty": "intermediate",
  "result": "red_win",
  "time_control": {
    "initial_minutes": 10,
    "increment_seconds": 5
  },
  "handicap": "none",
  "players": {
    "red": { "type": "human", "name": "玩家" },
    "black": { "type": "ai", "name": "中级AI" }
  },
  "moves": [
    {
      "ply": 1,
      "side": "red",
      "from": "a7",
      "to": "a4",
      "notation": "兵三进一",
      "time_spent_seconds": 5.2,
      "evaluation_before": 0.0,
      "evaluation_after": -0.1,
      "quality": "good"
    }
  ],
  "final_evaluation": {
    "raw_score": 1000,
    "winning_chance": 1.0
  },
  "analysis": {
    "blunders": 0,
    "mistakes": 1,
    "accuracy": 92.5
  }
}
```

### 6.2 用户设置存储

```json
{
  "user_id": "uuid-v4",
  "settings": {
    "theme": "dark",
    "piece_style": "traditional",
    "sound_enabled": true,
    "auto_hint": false,
    "show_coordinates": true,
    "confirm_resign": true,
    "auto_save": true
  },
  "ai_preferences": {
    "default_difficulty": "intermediate",
    "always_ponder": false,
    "use_opening_book": true
  },
  "statistics": {
    "total_games": 156,
    "wins": 78,
    "losses": 65,
    "draws": 13,
    "current_streak": 3,
    "favorite_openings": ["飞相局", "仙人指路"]
  }
}
```

## 七、性能指标

### 7.1 响应时间要求

| 功能 | 目标响应时间 | 最大可接受时间 |
|-----|------------|--------------|
| 移动棋子 | < 50ms | < 100ms |
| 生成合法走法 | < 10ms | < 50ms |
| AI思考（入门） | < 500ms | < 1s |
| AI思考（初级） | < 2s | < 5s |
| AI思考（中级） | < 5s | < 10s |
| 局面评估 | < 5ms | < 20ms |
| 提示显示 | < 100ms | < 200ms |

### 7.2 内存使用

| 模块 | 峰值内存 | 备注 |
|-----|---------|-----|
| 基础游戏 | < 10MB | 静态棋盘 |
| AI搜索 | < 100MB | MCTS/AlphaBeta |
| 神经网络 | < 500MB | 如果启用 |
| 完整应用 | < 200MB | UI + 引擎 |

### 7.3 搜索引擎能力

| 难度 | 每秒节点数 | 搜索深度 | NPS (Nodes/sec) |
|-----|----------|---------|----------------|
| 入门 | ~10K | 2-3 | ~500K |
| 初级 | ~50K | 3-4 | ~1M |
| 中级 | ~100K | 4-6 | ~2M |
| 高级 | ~200K | 6-8 | ~5M |
| 大师 | ~500K | 8-12 | ~10M+ |

## 八、安全与可靠性

### 8.1 异常处理

```rust
pub enum ChessError {
    InvalidMove { reason: InvalidMoveReason },
    InvalidPosition { reason: String },
    EngineError { message: String },
    NetworkError { message: String },
    Timeout,
    StorageError { reason: String },
}

impl ChessError {
    pub fn user_message(&self) -> String {
        match self {
            ChessError::InvalidMove { reason } => match reason {
                InvalidMoveReason::WrongTurn => "还没轮到你走棋",
                InvalidMoveReason::EmptySource => "起点位置没有棋子",
                InvalidMoveReason::Blocked => "路径被阻挡",
                InvalidMoveReason::IllegalPieceMove => "该棋子不能这样走",
                InvalidMoveReason::WouldSelfCheck => "这样走会让自己被将军",
                InvalidMoveReason::NotInPalace => "将/士不能走出九宫",
                InvalidMoveReason::CannotCrossRiver => "象不能过河",
                // ...
            },
            // ...
        }
    }
}
```

### 8.2 输入验证

- 所有用户输入必须经过验证
- 棋盘状态变更前必须验证合法性
- FEN解析必须处理异常输入
- 网络通信必须防篡改

## 九、国际化

### 9.1 支持语言

| 语言 | 棋子显示 | 界面语言 |
|-----|---------|---------|
| 简体中文 | 中文 | 简体中文 |
| 繁体中文 | 中文 | 繁体中文 |
| 英文 | 字母/符号 | English |
| 日文 | 汉字 | 日本語 |

### 9.2 棋子显示映射

```rust
pub struct PieceDisplay {
    pub red_king: &'static str,      // 帅 / K / 玉
    pub red_advisor: &'static str,   // 仕 / A
    pub red_bishop: &'static str,    // 相 / B
    pub red_knight: &'static str,    // 马 / N
    pub red_rook: &'static str,      // 车 / R
    pub red_cannon: &'static str,    // 炮 / C
    pub red_pawn: &'static str,      // 兵 / P
    // ... 黒方同理
}
```

## 十、测试规范

### 10.1 单元测试覆盖要求

| 模块 | 最低覆盖率 |
|-----|----------|
| 走法生成器 | 100% |
| 规则验证 | 100% |
| 局面评估 | 90% |
| 搜索引擎 | 85% |
| UI交互 | 80% |
| 整体 | 90% |

### 10.2 棋规合规性测试

```rust
#[cfg(test)]
mod chess_rules_tests {
    use super::*;

    #[test]
    fn test_knight_blocked_move() {
        // 马腿检测测试
        let board = BoardState::from_fen("rnbakabnr/9/1c5c1/p1p1p1p1p/9/9/P1P1P1P1P/1C5C1/9/RNBAKABNR w");
        let moves = MoveGenerator::generate_moves(&board, true);
        // 应该不包含被蹩马腿的走法
        assert!(!moves.contains(&Move::new(1, 9, 2, 7)));
    }

    #[test]
    fn test_pawn_river_movement() {
        // 兵过河测试
        // ... 更多测试用例
    }

    #[test]
    fn test_palace_restrictions() {
        // 九宫限制测试
        // ... 更多测试用例
    }

    #[test]
    fn test_checkmate_detection() {
        // 将死检测测试
        // ... 更多测试用例
    }
}
```

## 十一、部署与分发

### 11.1 编译配置

```toml
[package]
name = "china-chess-ai"
version = "1.0.0"
edition = "2021"

[features]
default = ["ui", "default-ai"]
ui = ["iced"]
default-ai = ["alphabeta"]
alphabeta = []
mcts = []
neural-network = ["tch-rs"]

[profile.release]
opt-level = 3
lto = true
codegen-units = 1
```

### 11.2 发布格式

- **Windows**: .exe 安装包
- **macOS**: .dmg 镜像
- **Linux**: .deb / .rpm 包
- **Web**: WASM 版本
- **移动端**: 未来规划

---

*文档版本: 1.0.0*
*最后更新: 2024年*
