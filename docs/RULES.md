# 中国象棋规则完整文档

## 一、棋盘与棋子概述

### 1.1 棋盘规格

中国象棋棋盘由**九条平行竖线**和**十条平行横线**组成，共计九十个交叉点，这些交叉点就是棋子可以落子的位置。

```
    9  8  7  6  5  4  3  2  1    <-- 列号（竖线编号）

  ┌──┬──┬──┬──┬──┬──┬──┬──┐
10│  │  │  │  │  │  │  │  │  │
  ├──┼──┼──┼──┼──┼──┼──┼──┤
9 │  │  │  │  │  │  │  │  │  │
  ├──┼──┼──┼──┼──┼──┼──┼──┤
8 │  │  │  │  │  │  │  │  │  │
  ├──┼──┼──┼──┼──┼──┼──┼──┤
7 │  │  │  │  │  │  │  │  │  │  <-- 楚河汉界
  ├──┼──┼──┼──┼──┼──┼──┼──┤   (中间没有横线)
6 │  │  │  │  │  │  │  │  │  │
  ├──┼──┼──┼──┼──┼──┼──┼──┤
5 │  │  │  │  │  │  │  │  │  │
  ├──┼──┼──┼──┼──┼──┼──┼──┤
4 │  │  │  │  │  │  │  │  │  │
  ├──┼──┼──┼──┼──┼──┼──┼──┤
3 │  │  │  │  │  │  │  │  │  │
  ├──┼──┼──┼──┼──┼──┼──┼──┤
2 │  │  │  │  │  │  │  │  │  │
  ├──┼──┼──┼──┼──┼──┼──┼──┤
1 │  │  │  │  │  │  │  │  │  │
  └──┴──┴──┴──┴──┴──┴──┴──┘
    a  b  c  d  e  f  g  h  i    <-- 竖线编号（英文）
```

**关键区域说明：**

| 区域 | 位置 | 说明 |
|-----|------|-----|
| **楚河汉界** | 第5行（从红方数第4、5行之间） | 将棋盘分为两个相等的部分，象征楚汉相争的鸿沟 |
| **九宫格** | 棋盘两端 | 将（帅）和士（仕）活动的区域，共3×3=9个点 |
| **己方阵地** | 各方后六行 | 象、马、兵等不过河棋子不能进入的区域 |

### 1.2 棋子布局

双方各有十六枚棋子，布局如下：

```
                            黑方（上方）
      車 馬 象 士 将 士 象 馬 車    (各1个)
      丙 戊 己 庚 辛 壬 癸 子 丑    (九宫格编号)
      包 卒 卒 卒 卒 卒            (炮1个，卒5个)
      ────────────────────────    楚河汉界
      ────────────────────────
      兵 兵 兵 兵 兵              (兵5个)
      午 巳 申 未 戌              (九宫格编号)
      馬 傌 相 傌 仕 仕 傌 馬 傌  (马2个，象2个，仕2个)
      俥 砲 象 士 将 士 象 砲 俥  (车2个，炮2个)
                            红方（下方）

注意：传统布局使用天干地支编号，本文档使用现代坐标系统。
```

### 1.3 棋子价值

理解棋子价值对于评估局面和制定策略至关重要：

| 棋子 | 红方名称 | 黑方名称 | 基础分值 | 相对价值 | 说明 |
|-----|---------|---------|---------|---------|-----|
| 将/帅 | 帅 | 将 | 无价 | - | 失去即输棋 |
| 车 | 车 | 俥 | 1000 | 10分 | 最强棋子 |
| 炮 | 炮 | 砲 | 500 | 5分 | 远程攻击能力强 |
| 马 | 马 | 傌 | 400 | 4分 | 攻击灵活，有马腿限制 |
| 象 | 相 | 象 | 200 | 2分 | 防守型，不能过河 |
| 士 | 仕 | 士 | 200 | 2分 | 只能走斜线，在九宫内 |
| 兵 | 兵 | 卒 | 100 | 1分 | 过河前只能前进，过河后可横走 |

**价值评估说明：**
- 棋子价值不是固定的，需要根据位置、局面和棋子功能动态评估
- 车的价值最高且稳定，是最有力的进攻棋子
- 炮在开局时价值较低，但残局阶段价值很高
- 马在有己方棋子阻挡时价值大减（蹩马腿）
- 兵的价值随位置变化：过河兵价值上升，底线兵价值下降

---

## 二、棋子走法与吃子规则

### 2.1 将（帅）— 双方统帅

**走法规则：**
- 每步只能移动一格
- 方向不限：上下左右均可
- 只能在九宫格内活动

**吃子规则：**
- 可以吃掉九宫格内对方的棋子
- 不能走出九宫格

**特殊规则：**
- 将和帅不能直接对面
- 如果在同一竖线上且中间无任何棋子，则先走的一方为输

**代码实现：**

```rust
impl MoveGenerator {
    fn generate_king_moves(board: &Board, x: usize, y: usize, red: bool, moves: &mut Vec<Move>) {
        let palace = if red { 7..=9 } else { 0..=2 };  // 九宫格行范围
        if !palace.contains(&y) {
            return;  // 不在九宫格内，不能移动
        }

        // 四个方向各走一格
        for &(dx, dy) in &[(0, -1), (0, 1), (-1, 0), (1, 0)] {
            let nx = x as i32 + dx;
            let ny = y as i32 + dy;

            // 检查边界
            if nx < 0 || nx >= BOARD_WIDTH as i32 || ny < 0 || ny >= BOARD_HEIGHT as i32 {
                continue;
            }
            let nx = nx as usize;
            let ny = ny as usize;

            // 检查是否在九宫格内（列必须在3-5之间）
            if !palace.contains(&ny) || (nx < 3 || nx > 5) {
                continue;
            }

            let target = board.squares[ny][nx];
            // 可以走到空位或吃掉对方棋子
            if target.is_empty() || target.is_side(!red) {
                moves.push(Move::new(x, y, nx, ny));
            }
        }

        // 将帅对面规则检测
        if x == 4 {  // 在中间竖线上
            let direction = if red { -1 } else { 1 };  // 红方向上，黑方向下
            let start_y = y as i32 + direction;
            let end_y = if red { 0 } else { 9 };

            for ny in start_y..=end_y {
                let ny = ny as usize;
                if board.squares[ny][4].is_empty() {
                    continue;  // 继续检查下一格
                }
                // 遇到对方将/帅，形成将军
                let target = board.squares[ny][4];
                if red && target == Piece::BlackKing {
                    moves.push(Move::new(x, y, 4, ny));
                } else if !red && target == Piece::RedKing {
                    moves.push(Move::new(x, y, 4, ny));
                }
                break;  // 遇到棋子，停止检查
            }
        }
    }
}
```

**将（帅）走法图示：**

```
九宫格内可移动位置（以红帅为例）：
    ┌───┬───┬───┐
    │   │ ● │   │  ● 表示可移动到的位置
    ├───┼───┼───┤
    │ ● │ 帅│ ● │
    ├───┼───┼───┤
    │   │ ● │   │
    └───┴───┴───┘
    
  ● = 可移动位置（每步一格，四面可走）
```

### 2.2 士（仕）— 贴身护卫

**走法规则：**
- 每方有两枚士（红方称仕，黑方称士）
- 只能在九宫格内沿对角线方向移动一格
- 不能走直线

**吃子规则：**
- 可以吃掉九宫格内斜线上对方的棋子

**代码实现：**

```rust
impl MoveGenerator {
    fn generate_advisor_moves(board: &Board, x: usize, y: usize, red: bool, moves: &mut Vec<Move>) {
        let palace = if red { 7..=9 } else { 0..=2 };
        if !palace.contains(&y) {
            return;  // 不在九宫格内
        }

        // 四个对角线方向
        for &(dx, dy) in &[(-1, -1), (-1, 1), (1, -1), (1, 1)] {
            let nx = x as i32 + dx;
            let ny = y as i32 + dy;

            if nx < 0 || nx >= BOARD_WIDTH as i32 || ny < 0 || ny >= BOARD_HEIGHT as i32 {
                continue;
            }
            let nx = nx as usize;
            let ny = ny as usize;

            // 检查是否在九宫格内
            if !palace.contains(&ny) || (nx < 3 || nx > 5) {
                continue;
            }

            let target = board.squares[ny][nx];
            if target.is_empty() || target.is_side(!red) {
                moves.push(Move::new(x, y, nx, ny));
            }
        }
    }
}
```

**士（仕）走法图示：**

```
九宫格内走法（以红仕为例）：
    ┌───┬───┬───┐
    │ ● │   │ ● │  ● 表示可移动到的位置
    ├───┼───┼───┤
    │   │ 仕│   │  只能沿对角线走一格
    ├───┼───┼───┤
    │ ● │   │ ● │
    └───┴───┴───┘
    
  ● = 可移动位置（对角线移动）
```

### 2.3 象（相）— 守护疆土

**走法规则：**
- 每方有两象（红方称相，黑方称象）
- 走"田"字格对角线，一次移动两格
- 不能过河（红象只能在本方阵地6-9行，黑象只能在本方阵地0-3行）

**吃子规则：**
- 可以吃掉对角线两格处对方的棋子

**阻挡规则（象眼）：**
- 在移动路径的对角线第一格（即"象眼"位置）如有棋子阻挡，则不能走
- 象眼可以是己方或对方的棋子

**代码实现：**

```rust
impl MoveGenerator {
    fn generate_bishop_moves(board: &Board, x: usize, y: usize, red: bool, moves: &mut Vec<Move>) {
        let river = if red { 5 } else { 4 };  // 红方河界在上方第5行（0-indexed）
        
        // 四个对角线方向，各走两格
        for &(dx, dy) in &[(-2, -2), (-2, 2), (2, -2), (2, 2)] {
            let nx = x as i32 + dx;
            let ny = y as i32 + dy;

            // 检查边界
            if nx < 0 || nx >= BOARD_WIDTH as i32 || ny < 0 || ny >= BOARD_HEIGHT as i32 {
                continue;
            }
            let nx = nx as usize;
            let ny = ny as usize;

            // 检查是否过河（红象只能在上方，黑象只能在下方）
            if (red && ny > river) || (!red && ny < river) {
                continue;  // 过河了，不能走
            }

            // 检查目标位置
            let target = board.squares[ny][nx];
            if target.is_empty() || target.is_side(!red) {
                // 检查象眼（中间一格是否有阻挡）
                if !Self::is_bishop_blocked(board, x, y, nx, ny) {
                    moves.push(Move::new(x, y, nx, ny));
                }
            }
        }
    }

    fn is_bishop_blocked(board: &Board, x1: usize, y1: usize, x2: usize, y2: usize) -> bool {
        // 计算象眼位置（中间一格）
        let dx = (x2 as i32 - x1 as i32).signum();
        let dy = (y2 as i32 - y1 as i32).signum();
        let block_x = (x1 as i32 + dx) as usize;
        let block_y = (y1 as i32 + dy) as usize;

        // 象眼有棋子则被阻挡
        !board.squares[block_y][block_x].is_empty()
    }
}
```

**象（相）走法图示：**

```
走法示例（以红相在原点为例）：

    8 ──┬───┬───┬───┬──
       │   │   │   │
    7 ──┼───┼───┬───┼──
       │   │ ○ │   │     ○ = 象眼位置（必须为空）
    6 ──┼───相──┼───┤
       │   │   │   │
    5 ──┼───┼───┼───┼──  <-- 楚河汉界（不能过河）
       │   │   │   │
    4 ──┼───┼───┼───┤
       │   │   │   │
    
    有效走法：相走田字对角线
    无效走法：象眼有棋子阻挡
```

### 2.4 马（傌）— 灵活突击

**走法规则：**
- 每方有两马（红方称马，黑方称傌）
- 走"日"字格，先横走或竖走一格，再沿斜方向走一格
- 整体移动类似于英文字母"L"

**阻挡规则（蹩马腿）：**
- 马的第一步方向（即"马腿"方向）如有棋子阻挡，则不能向斜方向移动
- 马腿可以是己方或对方的棋子

**代码实现：**

```rust
impl MoveGenerator {
    fn generate_knight_moves(board: &Board, x: usize, y: usize, red: bool, moves: &mut Vec<Move>) {
        // 马的八种可能走法
        let knight_moves = [
            (-2, -1),  // 左上远
            (-2, 1),   // 左下远
            (-1, -2),  // 左上近
            (-1, 2),   // 左下近
            (1, -2),   // 右上近
            (1, 2),    // 右下近
            (2, -1),   // 右上远
            (2, 1),    // 右下远
        ];

        for &(dx, dy) in &knight_moves {
            let nx = x as i32 + dx;
            let ny = y as i32 + dy;

            // 检查边界
            if nx < 0 || nx >= BOARD_WIDTH as i32 || ny < 0 || ny >= BOARD_HEIGHT as i32 {
                continue;
            }
            let nx = nx as usize;
            let ny = ny as usize;

            let target = board.squares[ny][nx];
            if target.is_empty() || target.is_side(!red) {
                // 检查是否被蹩马腿
                // 如果dx是±2，说明先走横向，马腿在左右
                // 如果dy是±2，说明先走纵向，马腿在上下的位置
                if Self::is_knight_blocked(board, x, y, dx, dy) {
                    continue;  // 被蹩马腿，不能走
                }
                moves.push(Move::new(x, y, nx, ny));
            }
        }
    }

    fn is_knight_blocked(board: &Board, x: usize, y: usize, dx: i32, dy: i32) -> bool {
        // 确定马腿位置
        // dx的绝对值为2时，先走横向，马腿在左右
        // dy的绝对值为2时，先走纵向，马腿在上下
        let block_dx = if dx.abs() == 2 { dx.signum() } else { 0 };
        let block_dy = if dy.abs() == 2 { dy.signum() } else { 0 };

        let block_x = (x as i32 + block_dx) as usize;
        let block_y = (y as i32 + block_dy) as usize;

        // 马腿位置有棋子则被阻挡
        !board.squares[block_y][block_x].is_empty()
    }
}
```

**马（傌）走法图示：**

```
走法示例（以红马在中心为例）：

        a     b     c
    8 ──┬─────┬─────┬──
        │     │     │
    7 ──┼──┌──┴──┌──┴──
        │  │  ●  │  ●  │    ● = 马可以到达的位置（8个方向）
    6 ──┼──┤●    │     │
        │  │     │     │
    5 ──┼──┴──┬──┴──┬──  <-- 如果a6有棋子，b7位置不可达（蹩马腿）
        │     │     │
    4 ──┤  马  │     │
        │     │     │
    
    ● = 可移动位置（8个日字格）
    × = 被蹩马腿（如果该位置有棋子）
    
    蹩马腿示例：
    马在c3，b4有棋子，则不能走到a2和a4
```

### 2.5 车（俥）— 攻无不克

**走法规则：**
- 每方有一车（红方称车，黑方称俥）
- 是威力最大的棋子之一
- 可以沿着横线或竖线移动任意步数
- 中间不能有棋子阻挡

**吃子规则：**
- 可以吃掉阻挡路线上第一颗遇到的对方棋子

**代码实现：**

```rust
impl MoveGenerator {
    fn generate_rook_moves(board: &Board, x: usize, y: usize, red: bool, moves: &mut Vec<Move>) {
        // 四个直线方向
        let directions = [(0, -1), (0, 1), (-1, 0), (1, 0)];

        for &(dx, dy) in &directions {
            let mut nx = x as i32;
            let mut ny = y as i32;

            // 沿一个方向前进，直到边界或被阻挡
            loop {
                nx += dx;
                ny += dy;

                // 检查边界
                if nx < 0 || nx >= BOARD_WIDTH as i32 || ny < 0 || ny >= BOARD_HEIGHT as i32 {
                    break;
                }
                let nx = nx as usize;
                let ny = ny as usize;

                let target = board.squares[ny][nx];
                if target.is_empty() {
                    // 空位，可以走到
                    moves.push(Move::new(x, y, nx, ny));
                } else {
                    // 遇到棋子
                    if target.is_side(!red) {
                        // 是对方棋子，可以吃掉
                        moves.push(Move::new(x, y, nx, ny));
                    }
                    // 遇到己方棋子或吃掉对方棋子后，停止搜索
                    break;
                }
            }
        }
    }
}
```

**车（俥）走法图示：**

```
走法示例（以红车在中心为例）：

    8 ──┬─────┬─────┬──
        │  ●  │  ●  │
    7 ──┼──┌──┴──┌──┴──
        │  │  │  │
    6 ──┼──┤  ●  │     │
        │  │  │  │
    5 ──┼──┴──┬──┴──┬──
        │  ●  │  ●  │
    4 ──┤  车  │     │
        │     │     │
    
    ● = 可移动位置（整条直线，可远可近）
    ●● = 对方棋子，可吃掉
```

### 2.6 炮（砲）— 隔山打牛

**走法规则：**
- 每方有一炮（红方称炮，黑方称砲）
- 走法与车相同，可以沿着横线或竖线移动任意步数
- 不吃子时走法与车完全相同
- 吃子时必须有"炮架"（即隔一个棋子）

**吃子规则：**
- 炮不能直接吃子
- 必须隔一个棋子（称为"炮架"或"炮台"）才能吃掉对方棋子
- 炮架可以是己方或对方的棋子
- 炮架与炮之间不能有其他棋子

**代码实现：**

```rust
impl MoveGenerator {
    fn generate_cannon_moves(board: &Board, x: usize, y: usize, red: bool, moves: &mut Vec<Move>) {
        // 四个直线方向
        let directions = [(0, -1), (0, 1), (-1, 0), (1, 0)];

        for &(dx, dy) in &directions {
            let mut nx = x as i32;
            let mut ny = y as i32;
            let mut jumped = false;  // 是否已经跳过炮架

            loop {
                nx += dx;
                ny += dy;

                // 检查边界
                if nx < 0 || nx >= BOARD_WIDTH as i32 || ny < 0 || ny >= BOARD_HEIGHT as i32 {
                    break;
                }
                let nx = nx as usize;
                let ny = ny as usize;

                let target = board.squares[ny][nx];

                if !jumped {
                    // 还未跳过炮架
                    if target.is_empty() {
                        // 空位，可以走到（不吃子时与车走法相同）
                        moves.push(Move::new(x, y, nx, ny));
                    } else {
                        // 遇到棋子，成为炮架
                        jumped = true;
                    }
                } else {
                    // 已经跳过炮架，可以吃子
                    if target.is_side(!red) {
                        // 是对方棋子，可以吃掉
                        moves.push(Move::new(x, y, nx, ny));
                        // 吃完子后停止搜索
                        break;
                    } else if !target.is_empty() {
                        // 是己方棋子，阻挡，不能继续
                        break;
                    }
                    // 空位，继续搜索
                }
            }
        }
    }
}
```

**炮（砲）走法图示：**

```
不吃子时的走法（与车相同）：
    ● = 可移动位置（直线任意步数）

    8 ──┬─────┬─────┬──
        │  ●  │  ●  │
    7 ──┼──┌──┴──┌──┴──
        │  │  │  │
    6 ──┼──┤  ●  │     │
        │  │  │  │
    5 ──┼──┴──┬──┴──┬──
        │  ●  │  ●  │
    4 ──┤  炮  │     │
        │     │     │

吃子时的走法（必须有炮架）：
    
    8 ──┬─────┬─────┬──
        │  │  │  │
    7 ──┼──┌──┼──┌──┴──
        │  │  │  │
    6 ──┼──┤  架  │     │  ← 炮架（可以是己方或对方棋子）
        │  │  │  │
    5 ──┼──┴──┬──┴──┬──
        │  ●  │  ●  │
    4 ──┤  炮  │  卒  │     ← 卒是对方棋子，可以吃掉
        │     │     │       但中间必须有炮架
```

### 2.7 兵（卒）— 小兵过河

**走法规则：**
- 每方有五兵（红方称兵，黑方称卒）
- 过河前只能向前移动一格（红方向上，黑方向下）
- 过河后除了可以继续向前移动外，还可以向左或向右移动一格
- 任何时候都不能后退

**吃子规则：**
- 与走法相同，过河前只能吃正前方的棋子
- 过河后可以吃正前方或左右相邻的棋子

**代码实现：**

```rust
impl MoveGenerator {
    fn generate_pawn_moves(board: &Board, x: usize, y: usize, red: bool, moves: &mut Vec<Move>) {
        let forward = if red { -1 } else { 1 };  // 红方向上（y减小），黑方向下（y增大）

        // 前进一格
        let ny = y as i32 + forward;
        if ny >= 0 && ny < BOARD_HEIGHT as i32 {
            let ny = ny as usize;
            let target = board.squares[ny][x];
            if target.is_empty() || target.is_side(!red) {
                moves.push(Move::new(x, y, x, ny));
            }
        }

        // 过河后的横向移动
        let river = if red { 5 } else { 4 };  // 红方河界在上方第5行
        if (red && y <= river) || (!red && y >= river) {
            // 已过河，可以左右移动
            for &(dx, _) in &[(-1, 0), (1, 0)] {
                let nx = x as i32 + dx;
                if nx < 0 || nx >= BOARD_WIDTH as i32 {
                    continue;
                }
                let nx = nx as usize;
                let ny = y;  // 横向移动不改变y坐标

                let target = board.squares[ny][nx];
                if target.is_side(!red) {  // 只能吃子，不能走到空位
                    moves.push(Move::new(x, y, nx, ny));
                }
            }
        }
    }
}
```

**兵（卒）走法图示：**

```
红兵走法（从初始位置开始）：

初始位置(y=6)：
    6 ── 兵 ──     过河前只能向前（向上）走一格
    
过河后(y=4)：
    4 ──┬──┬──┬──┬──┐
        │  │  │  │  │
        兵←→卒←→兵    前进或左右横走一格
        │  │  │  │  │
    
    ←→ = 过河后可横向移动
    
黑卒走法（从初始位置开始）：

初始位置(y=3)：
    3 ── 卒 ──     过河前只能向前（向下）走一格

过河后(y=5)：
    5 ──┬──┬──┬──┬──┐
        │  │  │  │  │
        卒←→兵←→卒    前进或左右横走一格
        │  │  │  │  │

兵卒的关键规则：
1. 任何时候都不能后退
2. 过河前不能横向移动
3. 过河后可以横向移动，但只能走一格
```

---

## 三、胜负判定

### 3.1 将军与将死

**将军（Check）：**
当一方棋子威胁对方将（帅）时，称为将军。被将军的一方必须应将。

**将死（Checkmate）：**
被将军的一方无法解除将军状态，称为将死，判负。

**应将方式：**
1. 吃掉对方将军的棋子
2. 用己方棋子挡住将军线路
3. 将（帅）移动到安全位置

**代码实现：**

```rust
impl Board {
    /// 检测是否被将军
    pub fn is_in_check(&self, red: bool) -> bool {
        let king_pos = match self.find_king(red) {
            Some(pos) => pos,
            None => return false,  // 找不到王，异常情况
        };

        let opponent = !red;
        let (kx, ky) = king_pos;

        // 检查对方所有棋子是否能攻击到王
        for y in 0..BOARD_HEIGHT {
            for x in 0..BOARD_WIDTH {
                if self.squares[y][x].is_side(opponent) {
                    if self.can_attack(x, y, kx, ky, red) {
                        return true;
                    }
                }
            }
        }
        false
    }

    /// 检测是否将死
    pub fn is_checkmate(&self, red: bool) -> bool {
        if !self.is_in_check(red) {
            return false;  // 没有被将军，不是将死
        }

        // 生成所有合法走法
        let moves = MoveGenerator::generate_legal_moves(self, red);
        moves.is_empty()  // 无路可走则是将死
    }
}
```

### 3.2 困毙（Stalemate）

**定义：**
当轮到一方走棋时，将（帅）没有被将军，但所有合法走法都会被对方将军或无路可走，这种情况称为困毙，判负。

```rust
impl Board {
    /// 检测是否困毙
    pub fn is_stalemate(&self, red: bool) -> bool {
        // 没有被将军
        if self.is_in_check(red) {
            return false;
        }

        // 所有棋子都无法走动
        let moves = MoveGenerator::generate_legal_moves(self, red);
        moves.is_empty()
    }
}
```

### 3.3 认输

任何一方都可以在任何时候认输。认输后游戏结束，对方获胜。

### 3.4 超时判负

正式比赛采用计时制，超时者判负。

---

## 四、和棋判定

### 4.1 双方均无法取胜

当双方都无法将死对方时，判为和棋。这需要根据局面进行专业判断。

### 4.2 重复局面

同一局面连续出现三次，且双方都无异议，判为和棋。

```rust
impl Position {
    /// 检测重复局面
    pub fn is_threefold_repetition(&self) -> bool {
        let current_hash = self.get_hash();
        let mut count = 0;

        // 检查历史局面
        for board in &self.move_history {
            if board.get_hash() == current_hash {
                count += 1;
                if count >= 3 {
                    return true;
                }
            }
        }
        false
    }
}
```

### 4.3 六十回合规则

双方走棋满六十回合（120步棋）后，双方都未吃掉对方一子，判为和棋。

```rust
impl Position {
    pub fn check_draw_by_fifty_move(&self) -> bool {
        // 五十回合规则（实际是六十回合无吃子）
        const MAX_HALFMOVES_WITHOUT_CAPTURE: usize = 120;
        self.halfmove_clock >= MAX_HALFMOVES_WITHOUT_CAPTURE
    }
}
```

### 4.4 双方提议和棋

任何一方可以提议和棋，如果对方同意则判和。

---

## 五、特殊规则

### 5.1 先行权

红方先行，双方轮流走棋。

### 5.2 摸子走子

- 摸到己方棋子后，必须走动该子（除非该子无法走动）
- 摸到对方棋子后，必须吃掉该子（除非无法吃掉）

### 5.3 落子无悔

棋子落下后，不得悔棋。

---

## 六、常用术语

### 6.1 基础术语

| 术语 | 解释 |
|-----|------|
| **将军** | 威胁对方将帅 |
| **应将** | 解除将军状态 |
| **将死** | 无法解除将军，判负 |
| **捉** | 威胁对方棋子 |
| **兑** | 双方同等价值棋子交换 |
| **弃子** | 主动牺牲棋子换取优势 |
| **杀** | 下一步将死对方 |
| **困毙** | 无子可动且未被将军，判负 |

### 6.2 战术术语

| 术语 | 解释 |
|-----|------|
| **抽将** | 同时攻击对方两个目标 |
| **双重威胁** | 一步棋制造两个威胁 |
| **闪击** | 移开遮挡棋子，露出后方攻击 |
| **腾挪** | 移动己方棋子以打开线路 |
| **控制** | 占领并控制某个区域 |
| **先手** | 掌握主动权 |
| **后手** | 被动应对 |

### 6.3 开局术语

| 术语 | 解释 |
|-----|------|
| **仙人指路** | 兵三进一或兵七进一 |
| **飞相局** | 相三进五 |
| **中炮** | 炮二平五或炮八平五 |
| **屏风马** | 马二进三后马八进七 |
| **反宫马** | 士角炮开局的一种 |
| **单提马** | 只跳一边马 |

### 6.4 局面术语

| 术语 | 解释 |
|-----|------|
| **先手** | 主动的一方 |
| **后手** | 被动的一方 |
| **均势** | 双方局面相当 |
| **优势** | 一方局面较好 |
| **劣势** | 一方局面较差 |
| **入局** | 进入有利的攻击状态 |
| **简化** | 兑换子力，减小变数 |

---

## 七、简单策略

### 7.1 开局原则

1. **尽快出车**：车是威力最大的棋子，应该尽快出动
2. **活通马路**：马要活才能发挥作用
3. **炮置要位**：炮要放在能够发挥远程攻击的位置
4. **占据要道**：抢占关键据点，控制重要线路
5. **保持协调**：子力之间要相互呼应

### 7.2 中局原则

1. **保持子力联系**：避免子力分散
2. **控制中心**：中心是兵家必争之地
3. **寻找战机**：抓住对方弱点
4. **注意防守**：不要只顾进攻而忽略防守
5. **审时度势**：根据局面选择进攻或防守

### 7.3 残局原则

1. **王的价值**：残局阶段王可以参与战斗
2. **兵的重要性**：过河兵价值倍增
3. **通路兵**：能够冲向对方底线的兵威力巨大
4. **子力兑换**：要考虑兑换后的局面
5. **抢杀**：有机会时要果断抢杀

---

## 八、代码实现注意事项

### 8.1 坐标系说明

本文档和代码实现使用以下坐标系：

```
    y
    ↑
    9  ┌──┬──┬──┬──┬──┬──┬──┬──┐
    8  │  │  │  │  │  │  │  │  │
    7  ├──┼──┼──┼──┼──┼──┼──┼──┤
    6  │  │  │  │  │  │  │  │  │    红方初始阵地
    5  ├──┼──┼──┼──┼──┼──┼──┼──┤
    4  │  │  │  │  │  │  │  │  │    楚河汉界
    3  ├──┼──┼──┼──┼──┼──┼──┼──┤
    2  │  │  │  │  │  │  │  │  │    黑方初始阵地
    1  ├──┼──┼──┼──┼──┼──┼──┼──┤
    0  │  │  │  │  │  │  │  │  │
       └──┴──┴──┴──┴──┴──┴──┴──┘
         0  1  2  3  4  5  6  7  8  → x

- x: 0-8，从左到右
- y: 0-9，从下到上（红方在下方，黑方在上方）
- 红方初始：车马象士将士象马车 在 y=9
- 黑方初始：車馬象士將士象馬車 在 y=0
```

### 8.2 颜色与阵营

```rust
pub enum Side {
    Red,   // 红方
    Black, // 黑方
}

impl Side {
    pub fn forward_direction(&self) -> i32 {
        match self {
            Side::Red => -1,  // 红方向上，y减小
            Side::Black => 1, // 黑方向下，y增大
        }
    }

    pub fn initial_rank(&self) -> usize {
        match self {
            Side::Red => 9,
            Side::Black => 0,
        }
    }

    pub fn palace_rows(&self) -> std::ops::RangeInclusive<usize> {
        match self {
            Side::Red => 7..=9,
            Side::Black => 0..=2,
        }
    }
}
```

### 8.3 测试用例

```rust
#[cfg(test)]
mod chess_rules_tests {

    #[test]
    fn test_knight_blocked_by_own_piece() {
        // 马腿检测：己方棋子阻挡
        let board = Board::from_fen("4k4/9/9/9/9/9/9/9/4K4 w").unwrap();
        // 在马旁边放置己方棋子
        board.set_piece(4, 8, Piece::RedKnight);
        board.set_piece(4, 7, Piece::RedPawn);  // 蹩马腿

        let moves = MoveGenerator::generate_legal_moves(&board, true);
        // 不应该包含被蹩马腿的走法
        assert!(!moves.contains(&Move::new(4, 8, 3, 6)));
        assert!(!moves.contains(&Move::new(4, 8, 5, 6)));
    }

    #[test]
    fn test_bishop_cannot_cross_river() {
        // 象不能过河
        let board = Board::from_fen("4k4/9/9/9/9/9/9/9/4K4 w").unwrap();
        board.set_piece(2, 5, Piece::RedBishop);  // 在河界上

        let moves = MoveGenerator::generate_legal_moves(&board, true);
        // 不应该有过河的走法
        for m in &moves {
            assert!(m.from_y > m.to_y || m.from_y == m.to_y);
        }
    }

    #[test]
    fn test_pawn_sideways_after_crossing_river() {
        // 兵过河后可以横走
        let board = Board::from_fen("4k4/9/9/9/9/9/9/9/4K4 w").unwrap();
        board.set_piece(4, 4, Piece::RedPawn);  // 已过河

        let moves = MoveGenerator::generate_legal_moves(&board, true);
        // 应该包含横向走法
        assert!(moves.iter().any(|m| m.from_x != m.to_x));
    }

    #[test]
    fn test_cannon_requires_screen_for_capture() {
        // 炮吃子需要炮架
        let board = Board::from_fen("9/9/9/9/4k4/9/9/9/9 w").unwrap();
        board.set_piece(4, 8, Piece::RedCannon);
        board.set_piece(4, 6, Piece::RedPawn);  // 炮架
        board.set_piece(4, 4, Piece::BlackKing);

        let moves = MoveGenerator::generate_legal_moves(&board, true);
        // 应该能吃掉对方的将
        assert!(moves.contains(&Move::new(4, 8, 4, 4)));
    }

    #[test]
    fn test_facing_kings_forbidden() {
        // 将帅不能对面
        let board = Board::from_fen("9/9/9/9/4k4/9/9/9/4K4 w").unwrap();

        let moves = MoveGenerator::generate_legal_moves(&board, true);
        // 红帅在4列，黑将在4列，中间无子，红方走帅到4列会形成对面
        // 应该被禁止或自动判负
    }
}
```

---

*文档版本：1.0.0*
*最后更新：2024年*
*象棋规则参考：《中国象棋竞赛规则（2020版）》*
