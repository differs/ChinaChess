// 坐标系统说明：
// x: 0-8 (从左到右)
// y: 0-9 (从下到上，红方在y=6-9)
// FEN坐标: a0 在左上角 (x=0, y=9)
// 我们的坐标: a0 在左下角 (x=0, y=0)

const FILES = 'abcdefghi';
const RANKS = '0123456789';

export const coordinates = {
  // 转换为代数记谱法 (x=0, y=0) -> "a0"
  toAlgebraic(x: number, y: number): string {
    if (x < 0 || x > 8 || y < 0 || y > 9) {
      return '';
    }
    return `${FILES[x]}${RANKS[y]}`;
  },

  // 从代数记谱法解析
  fromAlgebraic(algebraic: string): { x: number; y: number } | null {
    if (algebraic.length !== 2) return null;

    const file = algebraic[0].toLowerCase();
    const rank = algebraic[1];

    const x = FILES.indexOf(file);
    const y = RANKS.indexOf(rank);

    if (x === -1 || y === -1) return null;

    return { x, y };
  },

  // FEN坐标转内部坐标
  // FEN: a0 (左上) -> 内部: a0 (左下)
  fenToInternal(fenX: number, fenY: number): { x: number; y: number } {
    return {
      x: fenX,
      y: 9 - fenY,
    };
  },

  // 内部坐标转FEN坐标
  internalToFen(x: number, y: number): { fenX: number; fenY: number } {
    return {
      fenX: x,
      fenY: 9 - y,
    };
  },

  // 验证坐标是否有效
  isValid(x: number, y: number): boolean {
    return x >= 0 && x <= 8 && y >= 0 && y <= 9;
  },

  // 获取两个位置之间的曼哈顿距离
  manhattanDistance(
    from: { x: number; y: number },
    to: { x: number; y: number }
  ): number {
    return Math.abs(from.x - to.x) + Math.abs(from.y - to.y);
  },

  // 获取两个位置之间的欧几里得距离
  euclideanDistance(
    from: { x: number; y: number },
    to: { x: number; y: number }
  ): number {
    return Math.sqrt(Math.pow(from.x - to.x, 2) + Math.pow(from.y - to.y, 2));
  },

  // 检查是否在同一行
  isSameRank(from: { x: number; y: number }, to: { x: number; y: number }): boolean {
    return from.y === to.y;
  },

  // 检查是否在同一列
  isSameFile(from: { x: number; y: number }, to: { x: number; y: number }): boolean {
    return from.x === to.x;
  },

  // 检查是否在对角线上
  isDiagonal(from: { x: number; y: number }, to: { x: number; y: number }): boolean {
    return Math.abs(from.x - to.x) === Math.abs(from.y - to.y);
  },

  // 获取方向
  getDirection(from: { x: number; y: number }, to: { x: number; y: number }): { dx: number; dy: number } {
    return {
      dx: Math.sign(to.x - from.x),
      dy: Math.sign(to.y - from.y),
    };
  },

  // 遍历两点之间的路径
  *walkPath(
    from: { x: number; y: number },
    to: { x: number; y: number }
  ): Generator<{ x: number; y: number }> {
    const { dx, dy } = coordinates.getDirection(from, to);
    let current = { x: from.x + dx, y: from.y + dy };

    while (
      current.x !== to.x ||
      current.y !== to.y
    ) {
      yield current;
      current = { x: current.x + dx, y: current.y + dy };
    }
  },
};
