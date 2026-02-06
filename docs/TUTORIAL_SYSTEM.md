# 中国象棋新手引导系统设计文档

## 一、系统概述

### 1.1 设计目标

本新手引导系统旨在帮助完全零基础的象棋爱好者快速入门，并逐步成长为具有一定水平的象棋爱好者。系统采用渐进式学习路径，结合互动练习和即时反馈，让学习过程既有趣又有效。

### 1.2 核心设计原则

1. **循序渐进**：从最基础的规则到高级战术，逐步深入
2. **互动实践**：边学边练，通过实践巩固知识
3. **即时反馈**：每一步操作都有明确的反馈和解释
4. **个性化学习**：根据用户水平动态调整难度和内容
5. **激励机制**：通过成就系统和进度追踪保持学习动力

### 1.3 用户旅程

```
┌─────────────────────────────────────────────────────────────────────────┐
│                         新手引导用户旅程                                  │
├─────────────────────────────────────────────────────────────────────────┤
│                                                                         │
│  ┌─────────┐    ┌─────────┐    ┌─────────┐    ┌─────────┐              │
│  │ 首次启动 │ -> │ 选择模式 │ -> │ 开始学习 │ -> │ 持续练习 │              │
│  └─────────┘    └─────────┘    └─────────┘    └─────────┘              │
│       │              │              │              │                    │
│       v              v              v              v                    │
│  ┌─────────┐    ┌─────────┐    ┌─────────┐    ┌─────────┐              │
│  │欢迎界面  │    │ 教程目录 │    │互动教程  │    │进阶挑战  │              │
│  │快速入门  │    │技能树    │    │练习模式  │    │复盘分析  │              │
│  └─────────┘    └─────────┘    └─────────┘    └─────────┘              │
│                                                                         │
└─────────────────────────────────────────────────────────────────────────┘
```

## 二、系统架构

### 2.1 模块结构

```
┌─────────────────────────────────────────────────────────────────────────┐
│                         新手引导系统架构                                  │
├─────────────────────────────────────────────────────────────────────────┤
│                                                                         │
│  ┌───────────────────────────────────────────────────────────────────┐ │
│  │                      TutorialController (教程控制器)               │ │
│  │  - 状态管理                                                         │ │
│  │  - 进度追踪                                                         │ │
│  │  - 难度调整                                                         │ │
│  └───────────────────────────────────────────────────────────────────┘ │
│                                                                         │
│  ┌───────────────────┬───────────────────┬───────────────────────────┐ │
│  │                   │                   │                           │ │
│  │  RuleTutorial     │  PracticeModule   │  AssessmentModule         │ │
│  │  (规则教程)        │  (练习模块)        │  (评估模块)               │ │
│  │                   │                   │                           │ │
│  │  - 棋盘认知        │  - 走法练习        │  - 水平测试               │ │
│  │  - 棋子走法        │  - 吃子练习        │  - 技能评估               │ │
│  │  - 胜负判定        │  - 将军练习        │  - 推荐路径               │ │
│  │  - 特殊规则        │  - 残局挑战        │                           │ │
│  │                   │                   │                           │ │
│  └───────────────────┴───────────────────┴───────────────────────────┘ │
│                                                                         │
│  ┌───────────────────┬───────────────────┬───────────────────────────┐ │
│  │                   │                   │                           │ │
│  │  HintSystem       │  FeedbackSystem   │  AchievementSystem        │ │
│  │  (提示系统)        │  (反馈系统)        │  (成就系统)               │ │
│  │                   │                   │                           │ │
│  │  - 走法提示        │  - 正误判断        │  - 学习成就               │ │
│  │  - 规则解释        │  - 原因说明        │  - 挑战勋章               │ │
│  │  - 策略建议        │  - 改进建议        │  - 进度徽章               │ │
│  │                   │  - 鼓励信息        │                           │ │
│  │                   │                   │                           │ │
│  └───────────────────┴───────────────────┴───────────────────────────┘ │
│                                                                         │
└─────────────────────────────────────────────────────────────────────────┘
```

### 2.2 核心数据结构

```rust
/// 教程状态
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct TutorialState {
    pub current_stage: TutorialStage,      // 当前阶段
    pub current_lesson: LessonId,          // 当前课程
    pub progress: TutorialProgress,        // 学习进度
    pub performance: TutorialPerformance,  // 学习表现
    pub settings: TutorialSettings,        // 用户设置
}

impl Default for TutorialState {
    fn default() -> Self {
        TutorialState {
            current_stage: TutorialStage::Introduction,
            current_lesson: LessonId::Welcome,
            progress: TutorialProgress::new(),
            performance: TutorialPerformance::new(),
            settings: TutorialSettings::default(),
        }
    }
}

/// 教程阶段
#[derive(Debug, Clone, Copy, PartialEq, Eq, PartialOrd, Ord)]
pub enum TutorialStage {
    Introduction,    // 入门介绍
    BasicRules,      // 基础规则
    PieceMovement,   // 棋子走法
    Tactics,         // 战术技巧
    Strategy,        // 策略思维
    Advanced,        // 高级技巧
    Mastery,         // 熟练掌握
}

/// 教程进度
#[derive(Debug, Clone)]
pub struct TutorialProgress {
    pub completed_lessons: HashSet<LessonId>,
    pub current_streak: u32,           // 连续学习天数
    pub total_time_spent: Duration,    // 总学习时间
    pub last_session_date: Option<SystemTime>,
    pub skill_points: HashMap<SkillType, u32>,  // 技能点
    pub level: u32,                    // 总等级
    pub experience: u32,               // 经验值
}

/// 学习表现
#[derive(Debug, Clone)]
pub struct TutorialPerformance {
    pub correct_moves: u32,
    pub wrong_moves: u32,
    pub hints_used: u32,
    pub average_time_per_move: Duration,
    pub streak_correct: u32,           // 连续正确
    pub mastery_levels: HashMap<SkillType, MasteryLevel>,
}

impl TutorialPerformance {
    pub fn accuracy(&self) -> f32 {
        let total = self.correct_moves + self.wrong_moves;
        if total == 0 { 0.0 } else { self.correct_moves as f32 / total as f32 }
    }
}

/// 技能类型
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash)]
pub enum SkillType {
    BoardRecognition,     // 棋盘识别
    PieceIdentification,  // 棋子识别
    BasicMovement,        // 基础走法
    Capture,              // 吃子技巧
    Check,                // 将军技法
    Defense,              // 防御技巧
    Opening,              // 开局知识
    Middlegame,           // 中局战术
    Endgame,              // 残局技巧
}

/// 技能掌握程度
#[derive(Debug, Clone, Copy, PartialEq, Eq, PartialOrd, Ord)]
pub enum MasteryLevel {
    Unlearned,    // 未学习
    Introduced,   // 已介绍
    Learning,     // 学习中
    Practicing,   // 练习中
    Competent,    // 熟练
    Proficient,   // 精通
    Mastered,     // 掌握
}
```

## 三、课程体系设计

### 3.1 课程结构

```
中国象棋教程课程体系
│
├─ 第一阶段：入门介绍
│  ├─ 1.1 欢迎来到中国象棋
│  ├─ 1.2 认识棋盘
│  ├─ 1.3 认识棋子
│  └─ 1.4 象棋的历史与文化
│
├─ 第二阶段：基础规则
│  ├─ 2.1 棋盘与坐标
│  ├─ 2.2 棋子的颜色与阵营
│  ├─ 2.3 回合与先后手
│  ├─ 2.4 胜负判定
│  └─ 2.5 和棋规则
│
├─ 第三阶段：棋子走法（核心）
│  ├─ 3.1 将帅的走法
│  ├─ 3.2 士仕的走法
│  ├─ 3.3 象相的走法
│  ├─ 3.4 马傌的走法（含马腿规则）
│  ├─ 3.5 车的走法
│  ├─ 3.6 炮的走法（含炮架规则）
│  ├─ 3.7 兵卒的走法（含过河规则）
│  └─ 3.8 综合练习
│
├─ 第四阶段：战术技巧
│  ├─ 4.1 将军与应将
│  ├─ 4.2 将死判定
│  ├─ 4.3 困毙
│  ├─ 4.4 吃子技巧
│  ├─ 4.5 捉双
│  └─ 4.6 简单杀王
│
├─ 第五阶段：策略思维
│  ├─ 5.1 开局原则
│  ├─ 5.2 子力出动
│  ├─ 5.3 中心控制
│  ├─ 5.4 兵卒运用
│  ├─ 5.5 子力协调
│  └─ 5.6 攻防转换
│
└─ 第六阶段：高级技巧
   ├─ 6.1 常用开局
   ├─ 6.2 残局基础
   ├─ 6.3 战术组合
   ├─ 6.4 局面判断
   └─ 6.5 复盘方法
```

### 3.2 课程详情设计

#### 3.2.1 第一课：欢迎界面

```rust
pub struct WelcomeLesson;

impl Lesson for WelcomeLesson {
    fn id(&self) -> LessonId { LessonId::Welcome }
    fn title(&self) -> String { "欢迎来到中国象棋" }
    fn description(&self) -> String {
        "欢迎开始中国象棋学习之旅！本教程将带你从零基础成长为象棋高手。"
    }
    fn objectives(&self) -> Vec<LessonObjective> {
        vec![
            LessonObjective {
                description: "了解本教程的学习路径",
                target_time: Duration::from_secs(30),
            },
            LessonObjective {
                description: "选择适合自己的学习起点",
                target_time: Duration::from_secs(60),
            },
        ]
    }

    fn content(&self) -> LessonContent {
        LessonContent::Interactive {
            elements: vec![
                ContentElement::WelcomeBanner {
                    title: "中国象棋",
                    subtitle: "传承千年的智慧游戏",
                    icon: "🏮",
                },
                ContentElement::Introduction {
                    text: "中国象棋是中国传统文化的瑰宝，融合了军事智慧与艺术美感。\
                           学习象棋不仅能锻炼思维，更能培养耐心与专注力。",
                },
                ContentElement::LearningPath {
                    stages: vec![
                        ("入门", "了解基本概念", 0),
                        ("基础", "掌握走法规则", 0),
                        ("进阶", "学习战术技巧", 0),
                        ("提高", "提升策略思维", 0),
                    ],
                },
                ContentElement::Choice {
                    question: "你之前下过象棋吗？",
                    options: vec![
                        ChoiceOption {
                            label: "完全没有接触过",
                            action: LessonAction::Goto(LessonId::BoardIntroduction),
                            recommended: true,
                        },
                        ChoiceOption {
                            label: "听说过但不太会下",
                            action: LessonAction::Goto(LessonId::PieceIntroduction),
                            recommended: true,
                        },
                        ChoiceOption {
                            label: "会一点基础规则",
                            action: LessonAction::Goto(LessonId::MovementOverview),
                            recommended: true,
                        },
                        ChoiceOption {
                            label: "比较熟练，想提高",
                            action: LessonAction::Goto(LessonId::StrategyIntroduction),
                            recommended: true,
                        },
                    ],
                },
            ],
        }
    }
}
```

#### 3.2.2 第二课：认识棋盘

```rust
pub struct BoardIntroductionLesson;

impl Lesson for BoardIntroductionLesson {
    fn id(&self) -> LessonId { LessonId::BoardIntroduction }
    fn title(&self) -> String { "认识棋盘" }
    fn objectives(&self) -> Vec<LessonObjective> {
        vec![
            LessonObjective {
                description: "了解棋盘的基本结构",
                target_time: Duration::from_secs(60),
            },
            LessonObjective {
                description: "认识楚河汉界和九宫格",
                target_time: Duration::from_secs(90),
            },
            LessonObjective {
                description: "理解坐标系统",
                target_time: Duration::from_secs(120),
            },
        ]
    }

    fn content(&self) -> LessonContent {
        LessonContent::Interactive {
            elements: vec![
                ContentElement::InfoBox {
                    title: "棋盘构成",
                    text: "中国象棋棋盘由9条竖线和10条横线组成，\
                           共90个交叉点，是棋子活动的地方。",
                    style: InfoBoxStyle::Tip,
                },
                ContentElement::AnnotatedBoard {
                    board_data: initial_board(),
                    annotations: vec![
                        Annotation {
                            area: BoardArea::River,
                            text: "楚河汉界：将棋盘分成两部分，象征楚汉相争",
                            show_permanently: true,
                        },
                        Annotation {
                            area: BoardArea::RedPalace,
                            text: "九宫格：红方将/帅的活动区域",
                            show_permanently: true,
                        },
                        Annotation {
                            area: BoardArea::BlackPalace,
                            text: "九宫格：黑方将/帅的活动区域",
                            show_permanently: true,
                        },
                    ],
                    interactive: false,
                },
                ContentElement::KnowledgePoint {
                    title: "重要区域",
                    points: vec![
                        ("楚河汉界", "第5行（从上数），中间没有横线分隔双方"),
                        ("九宫格", "两端3×3的区域，是将/帅和士/仕的活动范围"),
                        ("己方阵地", "各方后六行，象、马等不过河棋子不能进入"),
                    ],
                },
                ContentElement::InteractiveExercise {
                    exercise_type: ExerciseType::ClickIdentification,
                    instruction: "点击棋盘上的楚河汉界",
                    hint: "提示：在棋盘正中间，是一条横贯棋盘的线",
                    solution: ClickRegion::River,
                    on_complete: Some(Feedback::Correct {
                        message: "正确！楚河汉界是象棋棋盘的标志性设计",
                        explanation: Some("楚河汉界将棋盘分为相等的两部分，\
                                         红方在下，黑方在上。"),
                    }),
                },
                ContentElement::InteractiveExercise {
                    exercise_type: ExerciseType::ClickIdentification,
                    instruction: "点击红方的九宫格",
                    hint: "提示：红方在棋盘下方，九宫格是3×3的区域",
                    solution: ClickRegion::RedPalace,
                    on_complete: Some(Feedback::Correct {
                        message: "正确！红方九宫格在棋盘下方",
                        explanation: None,
                    }),
                },
            ],
        }
    }
}
```

#### 3.2.3 第三课：棋子走法（以马为例）

```rust
pub struct KnightMovementLesson;

impl Lesson for KnightMovementLesson {
    fn id(&self) -> LessonId { LessonId::KnightMovement }
    fn title(&self) -> String { "马（傌）的走法" }
    fn objectives(&self) -> Vec<LessonObjective> {
        vec![
            LessonObjective {
                description: "理解马走日字格的基本规则",
                target_time: Duration::from_secs(60),
            },
            LessonObjective {
                description: "掌握马腿阻挡规则",
                target_time: Duration::from_secs(180),
            },
            LessonObjective {
                description: "能在实际局面中正确移动马",
                target_time: Duration::from_secs(300),
            },
        ]
    }

    fn content(&self) -> LessonContent {
        LessonContent::Interactive {
            elements: vec![
                ContentElement::InfoBox {
                    title: "马的走法",
                    text: "马走'日'字格，一步横线或竖线，再沿斜线走一步。\
                           整体形状类似英文字母'L'。",
                    style: InfoBoxStyle::Important,
                },
                ContentElement::Diagram {
                    diagram_type: DiagramType::KnightMovement,
                    pieces: vec![
                        (Position::new(4, 5), Piece::RedKnight),
                    ],
                    highlighted_squares: vec![
                        (Position::new(3, 4), MoveType::Legal),
                        (Position::new(5, 4), MoveType::Legal),
                        (Position::new(2, 5), MoveType::Legal),
                        (Position::new(6, 5), MoveType::Legal),
                        (Position::new(3, 6), MoveType::Legal),
                        (Position::new(5, 6), MoveType::Legal),
                    ],
                    explanation: "马有8个可能的移动方向，形成日字格",
                },
                ContentElement::KnowledgePoint {
                    title: "马腿规则（蹩马腿）",
                    points: vec![
                        ("规则说明", "马第一步方向如有棋子阻挡，则不能向斜方向走"),
                        ("阻挡影响", "马腿可以是己方或对方的棋子"),
                        ("图示说明", "如果马腿位置有棋子，对应的斜向移动被禁止"),
                    ],
                },
                ContentElement::InteractiveExercise {
                    exercise_type: ExerciseType::MovePiece {
                        piece: Piece::RedKnight,
                        from: Position::new(1, 7),
                        valid_moves: vec![
                            Position::new(0, 5),
                            Position::new(2, 5),
                            Position::new(3, 6),
                            Position::new(3, 8),
                        ],
                        blocked_moves: vec![
                            (Position::new(2, 7), "马腿被己方车阻挡"),
                        ],
                    },
                    instruction: "红马在b8位置(1,7)，请选择可以走到的位置",
                    hint: "提示：注意检查马腿是否被阻挡",
                    on_complete: Some(Feedback::Correct {
                        message: "正确！你已经掌握了马的走法",
                        explanation: None,
                    }),
                },
                ContentElement::InteractiveExercise {
                    exercise_type: ExerciseType::MovePiece {
                        piece: Piece::RedKnight,
                        from: Position::new(4, 6),
                        valid_moves: vec![
                            Position::new(3, 4),
                            Position::new(5, 4),
                            Position::new(2, 5),
                            Position::new(6, 5),
                        ],
                        blocked_moves: vec![
                            (Position::new(3, 6), "马腿被卒阻挡，不能走"),
                            (Position::new(5, 6), "马腿被卒阻挡，不能走"),
                        ],
                    },
                    instruction: "红马在e7位置(4,6)，黑卒在d7(3,6)和f7(5,6)，\
                                 请问马可以走到哪些位置？",
                    hint: "提示：注意黑卒的位置，它们阻挡了马的斜向移动",
                    on_complete: Some(Feedback::Correct {
                        message: "正确！虽然卒是对方的棋子，但仍然阻挡马腿",
                        explanation: Some("无论是己方还是对方的棋子，\
                                         只要在马腿位置，都会阻挡马的移动。"),
                    }),
                },
                ContentElement::Summary {
                    title: "本课总结",
                    points: vec![
                        "马走日字格，一次横/竖加一次斜",
                        "马有8个可能的移动方向",
                        "马腿如有棋子阻挡，对应斜向移动被禁止",
                        "马腿可以是己方或对方的棋子",
                    ],
                    next_lesson: LessonId::RookMovement,
                },
            ],
        }
    }
}
```

### 3.3 练习模块设计

#### 3.3.1 练习类型枚举

```rust
pub enum PracticeModule {
    /// 走法练习
    MovementPractice(MovementPracticeConfig),
    /// 吃子练习
    CapturePractice(CapturePracticeConfig),
    /// 将军练习
    CheckPractice(CheckPracticeConfig),
    /// 残局挑战
    EndgameChallenge(EndgameChallengeConfig),
    /// 综合练习
    Comprehensive(ComprehensiveConfig),
}

pub struct MovementPracticeConfig {
    pub piece_types: Vec<PieceType>,      // 练习的棋子类型
    pub include_blocking: bool,           // 是否包含阻挡情况
    pub difficulty: PracticeDifficulty,
    pub time_limit: Option<Duration>,     // 可选的计时
    pub question_count: u8,               // 题目数量
}

pub struct CapturePracticeConfig {
    pub capture_types: Vec<CaptureType>,  // 吃子类型
    pub include_checkmates: bool,         // 是否包含将死
    pub difficulty: PracticeDifficulty,
    pub show_hint: bool,                  // 是否显示提示
}
```

#### 3.3.2 练习界面设计

```rust
pub struct PracticeView {
    pub state: PracticeState,
    pub board_display: BoardDisplay,
    pub question_panel: QuestionPanel,
    pub feedback_area: FeedbackArea,
    pub progress_indicator: ProgressIndicator,
    pub timer: Option<PracticeTimer>,
}

impl PracticeView {
    pub fn new(config: PracticeConfig) -> Self {
        PracticeView {
            state: PracticeState::Waiting,
            board_display: BoardDisplay::new(),
            question_panel: QuestionPanel::new(),
            feedback_area: FeedbackArea::new(),
            progress_indicator: ProgressIndicator::new(),
            timer: config.time_limit.map(|t| PracticeTimer::new(t)),
        }
    }
}

/// 练习状态
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum PracticeState {
    Waiting,           // 等待开始
    Presenting,        // 展示题目
    WaitingForInput,   // 等待输入
    Evaluating,        // 评估中
    Feedback,          // 显示反馈
    Completed,         // 完成
}
```

### 3.4 评估系统设计

```rust
pub struct AssessmentModule;

impl AssessmentModule {
    /// 进行水平测试
    pub fn assess_level(&self, config: AssessmentConfig) -> AssessmentResult {
        let mut assessment = Assessment::new(config);
        
        // 评估不同方面
        self.assess_rule_knowledge(&mut assessment);
        self.assess_movement_skills(&mut assessment);
        self.assess_tactical_ability(&mut assessment);
        self.assess_strategic_thinking(&mut assessment);
        
        assessment.finalize()
    }

    /// 根据测试结果推荐学习路径
    pub fn recommend_path(&self, result: &AssessmentResult) -> LearningPath {
        let mut path = LearningPath::new();

        if result.rule_knowledge < 60 {
            path.add_stage(TutorialStage::BasicRules);
        }
        if result.movement_skills < 70 {
            path.add_stage(TutorialStage::PieceMovement);
        }
        if result.tactical_ability < 50 {
            path.add_stage(TutorialStage::Tactics);
        }
        
        // 推荐挑战
        if result.overall_score > 80 {
            path.add_recommended_practice(PracticeType::AdvancedPuzzles);
        } else if result.overall_score > 60 {
            path.add_recommended_practice(PracticeType::IntermediatePuzzles);
        } else {
            path.add_recommended_practice(PracticeType::BasicMovement);
        }
        
        path
    }
}

/// 评估结果
#[derive(Debug, Clone)]
pub struct AssessmentResult {
    pub overall_score: u8,                    // 0-100
    pub rule_knowledge: u8,                   // 规则知识
    pub movement_skills: u8,                  // 走法技能
    pub tactical_ability: u8,                 // 战术能力
    pub strategic_thinking: u8,               // 策略思维
    pub strengths: Vec<SkillType>,            // 强项
    pub weaknesses: Vec<SkillType>,           // 弱项
    pub recommended_level: DifficultyLevel,   // 推荐难度
    pub detailed_feedback: String,            // 详细反馈
}
```

## 四、提示系统设计

### 4.1 提示级别

```rust
pub enum HintLevel {
    None,           // 无提示
    Visual,         // 仅视觉提示（高亮）
    Directional,    // 方向提示
    Partial,        // 部分提示
    Full,           // 完整提示
    Explanation,    // 详细解释
}

pub struct HintSystem {
    pub default_level: HintLevel,
    pub auto_show_best: bool,
    pub show_alternatives: bool,
    pub explanation_detail: ExplanationDetail,
}

impl HintSystem {
    pub fn get_hint(&self, context: &HintContext) -> Hint {
        match self.default_level {
            HintLevel::None => Hint::empty(),
            HintLevel::Visual => self.visual_hint(context),
            HintLevel::Directional => self.directional_hint(context),
            HintLevel::Partial => self.partial_hint(context),
            HintLevel::Full => self.full_hint(context),
            HintLevel::Explanation => self.explanation_hint(context),
        }
    }
}

/// 提示内容
#[derive(Debug, Clone)]
pub struct Hint {
    pub highlight_squares: Vec<BoardSquare>,  // 高亮位置
    pub arrow: Option<Arrow>,                  // 箭头指示
    pub text: String,                          // 文字提示
    pub animation: Option<HintAnimation>,      // 动画效果
}

pub struct HintContext {
    pub current_board: BoardState,
    pub available_moves: Vec<Move>,
    pub selected_piece: Option<(usize, usize)>,
    pub is_check: bool,
    pub is_checkmate: bool,
    pub turn: Side,
}
```

### 4.2 规则解释器

```rust
pub struct RuleExplainer {
    pub language: Language,
    pub detail_level: DetailLevel,
}

impl RuleExplainer {
    pub fn explain_move(&self, move_obj: &Move, board: &BoardState) -> MoveExplanation {
        MoveExplanation {
            piece: board.piece_at(move_obj.from),
            from: move_obj.from,
            to: move_obj.to,
            is_capture: board.piece_at(move_obj.to).is_some(),
            captured_piece: board.piece_at(move_obj.to),
            is_check: board.is_in_check(!board.side_to_move()),
            move_type: self.classify_move(move_obj, board),
            strategy: self.analyze_strategy(move_obj, board),
            tactical_notes: self.analyze_tactics(move_obj, board),
            rule_notes: self.get_rule_notes(move_obj, board),
        }
    }

    fn get_rule_notes(&self, move_obj: &Move, board: &BoardState) -> Vec<RuleNote> {
        let mut notes = Vec::new();
        let piece = board.piece_at(move_obj.from);

        match piece {
            Piece::RedKnight | Piece::BlackKnight => {
                if self.is_blocked(board, move_obj.from, move_obj.to) {
                    notes.push(RuleNote::KnightBlocked {
                        block_pos: self.get_block_pos(move_obj.from, move_obj.to),
                    });
                }
            }
            Piece::RedBishop | Piece::BlackBishop => {
                if self.is_across_river(move_obj.from, move_obj.to) {
                    notes.push(RuleNote::BishopCrossRiver);
                }
                if self.is_blocked(board, move_obj.from, move_obj.to) {
                    notes.push(RuleNote::BishopEyeBlocked);
                }
            }
            Piece::RedPawn | Piece::BlackPawn => {
                if self.has_crossed_river(move_obj.from, move_obj.to) {
                    notes.push(RuleNote::PawnCrossedRiver);
                }
                if move_obj.from_x != move_obj.to_x {
                    notes.push(RuleNote::PawnSideways);
                }
            }
            // ... 其他棋子
            _ => {}
        }

        notes
    }
}
```

## 五、反馈系统设计

### 5.1 反馈类型

```rust
pub enum Feedback {
    Correct {
        message: String,
        explanation: Option<String>,
    },
    Incorrect {
        message: String,
        correct_answer: String,
        explanation: String,
        hint: Option<String>,
    },
    Hint {
        message: String,
        suggestion: String,
    },
    Encouragement {
        message: String,
        emoji: Option<&'static str>,
    },
    Celebration {
        message: String,
        effect: CelebrationEffect,
    },
}

pub struct FeedbackDisplay {
    pub feedback: Feedback,
    pub display_duration: Duration,
    pub position: FeedbackPosition,
    pub style: FeedbackStyle,
}

impl FeedbackDisplay {
    pub fn new(feedback: Feedback) -> Self {
        FeedbackDisplay {
            feedback,
            display_duration: match feedback {
                Feedback::Correct { .. } => Duration::from_secs(2),
                Feedback::Incorrect { .. } => Duration::from_secs(4),
                Feedback::Hint { .. } => Duration::from_secs(3),
                Feedback::Encouragement { .. } => Duration::from_secs(2),
                Feedback::Celebration { .. } => Duration::from_secs(3),
            },
            position: FeedbackPosition::Overlay,
            style: FeedbackStyle::Modern,
        }
    }
}
```

### 5.2 错误分析与改进建议

```rust
pub struct ErrorAnalyzer;

impl ErrorAnalyzer {
    pub fn analyze_error(
        &self,
        user_move: &Move,
        correct_move: &Move,
        board: &BoardState,
    ) -> ErrorAnalysis {
        ErrorAnalysis {
            error_type: self.classify_error(user_move, correct_move, board),
            reason: self.get_error_reason(user_move, board),
            suggestion: self.get_suggestion(user_move, board),
            related_rule: self.find_related_rule(user_move, board),
            practice_recommendation: self.recommend_practice(user_move, board),
        }
    }

    fn classify_error(
        &self,
        user_move: &Move,
        correct_move: &Move,
        board: &BoardState,
    ) -> ErrorType {
        // 检测是否违反规则
        if !MoveValidator::is_legal(board, user_move) {
            return ErrorType::RuleViolation;
        }

        // 检测是否是好的走法
        let user_eval = board.make_move(*user_move).evaluate();
        let correct_eval = board.make_move(*correct_move).evaluate();

        let eval_diff = (correct_eval - user_eval).abs();

        if eval_diff > 500 {
            ErrorType::Blunder
        } else if eval_diff > 200 {
            ErrorType::Mistake
        } else if eval_diff > 50 {
            ErrorType::Inaccuracy
        } else {
            ErrorType::Acceptable
        }
    }
}
```

## 六、成就系统设计

### 6.1 成就类型

```rust
#[derive(Debug, Clone, PartialEq, Eq, Hash)]
pub enum Achievement {
    // 学习成就
    Achievement {
        id: AchievementId,
        name: String,
        description: String,
        icon: &'static str,
        rarity: AchievementRarity,
        requirement: AchievementRequirement,
    },

    // 关卡成就
    LevelAchievement {
        level: u32,
        title: String,
        badge: &'static str,
    },

    // 技能成就
    SkillAchievement {
        skill: SkillType,
        level: MasteryLevel,
        title: String,
    },

    // 挑战成就
    ChallengeAchievement {
        challenge_id: String,
        stars: u8,
        title: String,
    },

    // 特殊成就
    SpecialAchievement {
        id: String,
        name: String,
        description: String,
        secret: bool,
    },
}

pub enum AchievementRequirement {
    LessonCompleted(LessonId),
    SkillLevelReached { skill: SkillType, level: MasteryLevel },
    PracticeCount { module: PracticeType, count: u32 },
    AccuracyThreshold { module: PracticeType, threshold: f32 },
    Streak { days: u32 },
    TimeSpent { hours: u32 },
    ScoreThreshold { score: u32 },
    Custom { condition: fn() -> bool },
}
```

### 6.2 成就展示

```rust
pub struct AchievementDisplay {
    pub achievement: Achievement,
    pub unlocked_at: Option<SystemTime>,
    pub progress: Option<f32>,
}

impl AchievementDisplay {
    pub fn view(&self) -> Element<Message> {
        match &self.achievement {
            Achievement::Achievement {
                id,
                name,
                description,
                icon,
                rarity,
                ..
            } => {
                let rarity_color = match rarity {
                    AchievementRarity::Common => Color::GRAY,
                    AchievementRarity::Uncommon => Color::GREEN,
                    AchievementRarity::Rare => Color::BLUE,
                    AchievementRarity::Epic => Color::PURPLE,
                    AchievementRarity::Legendary => Color::GOLD,
                };

                Container::new(
                    Row::new()
                        .spacing(10)
                        .push(icon_view(*icon, *rarity))
                        .push(
                            Column::new()
                                .spacing(5)
                                .push(Text::new(name).size(16).weight(FontWeight::Bold))
                                .push(Text::new(description).size(12).color(Color::GRAY)),
                        ),
                )
                .style(ContainerStyle::Border {
                    color: rarity_color,
                    width: 2,
                })
                .into()
            }
        }
    }
}
```

## 七、进度追踪系统

### 7.1 进度数据结构

```rust
pub struct ProgressTracker {
    user_stats: UserStats,
    session_history: Vec<SessionRecord>,
    daily_goals: DailyGoals,
    weekly_challenges: WeeklyChallenge,
}

impl ProgressTracker {
    pub fn record_session(&mut self, session: SessionRecord) {
        self.session_history.push(session);
        self.update_daily_stats();
        self.check_achievements();
        self.save_progress();
    }

    pub fn get_dashboard(&self) -> ProgressDashboard {
        ProgressDashboard {
            total_games: self.user_stats.total_games,
            win_rate: self.user_stats.win_rate(),
            current_streak: self.user_stats.current_streak,
            level: self.user_stats.level,
            experience: self.user_stats.experience,
            skill_levels: self.get_skill_levels(),
            recent_achievements: self.get_recent_achievements(),
            daily_goal_progress: self.daily_goals.progress(),
            weekly_challenge_progress: self.weekly_challenges.progress(),
        }
    }
}

pub struct ProgressDashboard {
    pub total_games: u32,
    pub win_rate: f32,
    pub current_streak: u32,
    pub level: u32,
    pub experience: u32,
    pub skill_levels: HashMap<SkillType, MasteryLevel>,
    pub recent_achievements: Vec<Achievement>,
    pub daily_goal_progress: DailyGoalProgress,
    pub weekly_challenge_progress: WeeklyProgress,
}
```

### 7.2 技能等级可视化

```rust
pub struct SkillRadarChart {
    skills: Vec<(SkillType, u8)>,  // 技能类型和评分(0-100)
}

impl SkillRadarChart {
    pub fn new(skills: HashMap<SkillType, MasteryLevel>) -> Self {
        let mapped: Vec<(SkillType, u8)> = skills
            .iter()
            .map(|(skill, level)| (*skill, level.to_score()))
            .collect();
        SkillRadarChart { skills: mapped }
    }

    fn to_score(level: MasteryLevel) -> u8 {
        match level {
            MasteryLevel::Unlearned => 0,
            MasteryLevel::Introduced => 10,
            MasteryLevel::Learning => 25,
            MasteryLevel::Practicing => 40,
            MasteryLevel::Competent => 60,
            MasteryLevel::Proficient => 80,
            MasteryLevel::Mastered => 100,
        }
    }
}
```

## 八、界面设计规范

### 8.1 教程界面布局

```
┌─────────────────────────────────────────────────────────────────────────┐
│  ┌───────────────────────────────────────────────────────────────────┐ │
│  │  [返回]                                                        [设置] │ │
│  └───────────────────────────────────────────────────────────────────┘ │
│                                                                       │
│  ┌───────────────────────────────────────────────────────────────┐     │
│  │                     课程标题                                   │     │
│  │                  马（傌）的走法                                 │     │
│  └───────────────────────────────────────────────────────────────┘     │
│                                                                       │
│  ┌───────────────────────────────────────────────────────────────┐     │
│  │  进度: ████████████░░░░░░░░░░░░░░░░░  4/10                   │     │
│  └───────────────────────────────────────────────────────────────┘     │
│                                                                       │
│  ┌──────────────────────┐  ┌─────────────────────────────────────┐    │
│  │                      │  │                                     │    │
│  │    棋盘展示区域      │  │     知识内容区域                     │    │
│  │                      │  │                                     │    │
│  │   ┌──────────────┐   │  │  ┌─────────────────────────────┐   │    │
│  │   │              │   │  │  │                             │   │    │
│  │   │              │   │  │  │    马走'日'字格              │   │    │
│  │   │              │   │  │  │    一次横/竖+一次斜           │   │    │
│  │   │              │   │  │  │                             │   │    │
│  │   └──────────────┘   │  │  │    ⚠️ 注意马腿规则           │   │    │
│  │                      │  │  │    如果马腿被阻挡则不能走      │   │    │
│  │                      │  │  │                             │   │    │
│  └──────────────────────┘  │  └─────────────────────────────┘   │    │
│                            │                                     │    │
│                            └─────────────────────────────────────┘    │
│                                                                       │
│  ┌───────────────────────────────────────────────────────────────┐     │
│  │  [上一步]                                         [下一步 >]   │     │
│  └───────────────────────────────────────────────────────────────┘     │
│                                                                       │
└─────────────────────────────────────────────────────────────────────────┘
```

### 8.2 练习界面布局

```
┌─────────────────────────────────────────────────────────────────────────┐
│  ┌───────────────────────────────────────────────────────────────────┐ │
│  │  走法练习 - 马                                                    [暂停] │ │
│  └───────────────────────────────────────────────────────────────────┘ │
│                                                                       │
│  ┌───────────────────────────────────────────────────────────────┐     │
│  │  题号: 3/10    正确: 2    错误: 0    准确率: 100%     ⏱️ 00:15  │     │
│  └───────────────────────────────────────────────────────────────┘     │
│                                                                       │
│  ┌──────────────────────┐  ┌─────────────────────────────────────┐    │
│  │                      │  │                                     │    │
│  │    练习棋盘          │  │  ┌─────────────────────────────┐   │    │
│  │                      │  │  │ 题目说明                    │   │    │
│  │   ┌──────────────┐   │  │  │                             │   │    │
│  │   │              │   │  │  │ 红马在b8位置(1,7)           │   │    │
│  │   │   🐴(选中)   │   │  │  │ 请选择可以走到的位置         │   │    │
│  │   │              │   │  │  │                             │   │    │
│  │   └──────────────┘   │  │  │ 💡 提示                    │   │    │
│  │                      │  │  │ 注意马腿是否被阻挡           │   │    │
│  │                      │  │  │                             │   │    │
│  │                      │  │  └─────────────────────────────┘   │    │
│  │                      │  │                                     │    │
│  │                      │  │  ┌─────────────────────────────┐   │    │
│  │                      │  │  │ 反馈区域                    │   │    │
│  │                      │  │  │                             │   │    │
│  │                      │  │  │  ✓ 正确！                   │   │    │
│  │                      │  │  │  马成功跳到了目标位置        │   │    │
│  │                      │  │  │                             │   │    │
│  │                      │  │  └─────────────────────────────┘   │    │
│  │                      │  │                                     │    │
│  └──────────────────────┘  └─────────────────────────────────────┘    │
│                                                                       │
│  ┌───────────────────────────────────────────────────────────────┐     │
│  │  [放弃]                                                       [确认] │     │
│  └───────────────────────────────────────────────────────────────┘     │
│                                                                       │
└─────────────────────────────────────────────────────────────────────────┘
```

### 8.3 反馈动画设计

```rust
pub enum FeedbackAnimation {
    Success {
        color: Color,
        scale: f32,
        duration: Duration,
        particle_effect: bool,
    },
    Error {
        shake: bool,
        color: Color,
        duration: Duration,
    },
    Hint {
        highlight: HighlightStyle,
        pulse: bool,
    },
    Celebration {
        confetti: bool,
        stars: u8,
        text_animation: bool,
    },
}
```

## 九、用户设置

### 9.1 教程设置

```rust
pub struct TutorialSettings {
    pub language: Language,
    pub show_pinyin: bool,              // 显示拼音
    pub show_english: bool,             // 显示英文
    pub animation_speed: AnimationSpeed,
    pub sound_effects: bool,
    pub background_music: bool,
    pub auto_advance: bool,             // 自动进入下一步
    pub hint_frequency: HintFrequency,
    pub strict_mode: bool,              // 严格模式（错误时不让继续）
}

impl Default for TutorialSettings {
    fn default() -> Self {
        TutorialSettings {
            language: Language::SimplifiedChinese,
            show_pinyin: false,
            show_english: false,
            animation_speed: AnimationSpeed::Normal,
            sound_effects: true,
            background_music: false,
            auto_advance: false,
            hint_frequency: HintFrequency::OnRequest,
            strict_mode: false,
        }
    }
}
```

## 十、性能要求

### 10.1 响应时间

| 操作 | 目标时间 | 最大可接受时间 |
|-----|---------|--------------|
| 课程加载 | < 500ms | < 1s |
| 棋盘渲染 | < 50ms | < 100ms |
| 走法验证 | < 10ms | < 50ms |
| 提示生成 | < 100ms | < 200ms |
| 反馈显示 | < 50ms | < 100ms |
| 成就解锁 | < 100ms | < 200ms |

### 10.2 内存使用

| 模块 | 峰值内存 |
|-----|---------|
| 基础教程 | < 20MB |
| 完整教程 | < 50MB |
| 练习模块 | < 30MB |
| 成就系统 | < 10MB |
| 整体应用 | < 100MB |

---

*文档版本：1.0.0*
*最后更新：2024年*
