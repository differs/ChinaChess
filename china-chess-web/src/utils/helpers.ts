import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

// 合并CSS类名
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

// 格式化时间（秒 -> 分:秒）
export function formatTime(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}

// 格式化日期
export function formatDate(date: Date): string {
  return new Intl.DateTimeFormat('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

// 生成唯一ID
export function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

// 深度克隆对象
export function deepClone<T>(obj: T): T {
  return JSON.parse(JSON.stringify(obj));
}

// 防抖函数
export function debounce<T extends (...args: unknown[]) => unknown>(
  fn: T,
  delay: number
): (...args: Parameters<T>) => void {
  let timeoutId: ReturnType<typeof setTimeout>;

  return (...args: Parameters<T>) => {
    clearTimeout(timeoutId);
    timeoutId = setTimeout(() => fn(...args), delay);
  };
}

// 节流函数
export function throttle<T extends (...args: unknown[]) => unknown>(
  fn: T,
  limit: number
): (...args: Parameters<T>) => void {
  let inThrottle = false;

  return (...args: Parameters<T>) => {
    if (!inThrottle) {
      fn(...args);
      inThrottle = true;
      setTimeout(() => (inThrottle = false), limit);
    }
  };
}

// 存储相关
export const storage = {
  get: <T>(key: string, defaultValue: T): T => {
    try {
      const item = localStorage.getItem(key);
      return item ? JSON.parse(item) : defaultValue;
    } catch {
      return defaultValue;
    }
  },
  set: <T>(key: string, value: T): void => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (error) {
      console.error('Failed to save to localStorage:', error);
    }
  },
  remove: (key: string): void => {
    localStorage.removeItem(key);
  },
};

// 复制到剪贴板
export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

// 下载文件
export function downloadFile(content: string, filename: string, type = 'text/plain'): void {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

// 计算评估胜率百分比
export function winningChanceToPercent(chance: number): number {
  return Math.round(chance * 100);
}

// 评估分值格式化
export function formatScore(score: number): string {
  if (score > 0) {
    return `+${score.toFixed(1)}`;
  }
  return score.toFixed(1);
}

// 游戏结果消息
export function getGameResultMessage(
  status: string,
  fen: string
): string {
  const isRedToMove = fen.split(' ')[1] === 'w';

  switch (status) {
    case 'checkmate':
      return isRedToMove ? '黑方获胜!' : '红方获胜!';
    case 'stalemate':
      return '和棋!';
    case 'insufficient_material':
      return '子力不足，和棋!';
    case 'threefold_repetition':
      return '三次重复，和棋!';
    case 'fifty_move_rule':
      return '五十步规则，和棋!';
    case 'draw':
      return '和棋!';
    case 'red_timeout':
      return '黑方超时，红方获胜!';
    case 'black_timeout':
      return '红方超时，黑方获胜!';
    case 'red_resigned':
      return '红方认输，黑方获胜!';
    case 'black_resigned':
      return '黑方认输，红方获胜!';
    default:
      return '游戏结束';
  }
}
