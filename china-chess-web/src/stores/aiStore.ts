import { create } from 'zustand';
import { immer } from 'zustand/middleware/immer';
import { EvaluationInfo } from '../types/protocol';

interface AIState {
  // 当前思考状态
  isThinking: boolean;
  currentDepth: number;
  currentNodes: number;
  currentTime: number;
  currentEvaluation: EvaluationInfo | null;
  principalVariation: string[];

  // AI配置
  difficulty: string;
  showEvaluation: boolean;
  showPV: boolean;
  autoMove: boolean;

  // 设置
  setThinking: (thinking: boolean) => void;
  updateEvaluation: (evaluation: EvaluationInfo) => void;
  setDifficulty: (difficulty: string) => void;
  setConfig: (key: keyof AIState, value: unknown) => void;
}

const difficultyConfigs: Record<string, { depth: number; maxTimeMs: number }> = {
  beginner: { depth: 1, maxTimeMs: 500 },
  casual: { depth: 3, maxTimeMs: 1500 },
  intermediate: { depth: 4, maxTimeMs: 3000 },
  advanced: { depth: 6, maxTimeMs: 8000 },
  expert: { depth: 8, maxTimeMs: 15000 },
};

export const useAIStore = create<AIState>()(
  immer((set) => ({
    isThinking: false,
    currentDepth: 0,
    currentNodes: 0,
    currentTime: 0,
    currentEvaluation: null,
    principalVariation: [],
    difficulty: 'intermediate',
    showEvaluation: true,
    showPV: true,
    autoMove: false,

    setThinking: (thinking) =>
      set((draft) => {
        draft.isThinking = thinking;
      }),

    updateEvaluation: (evaluation) =>
      set((draft) => {
        draft.currentEvaluation = evaluation;
        draft.currentDepth = evaluation.depth;
        draft.currentNodes = evaluation.nodes ?? 0;
      }),

    setDifficulty: (difficulty) =>
      set((draft) => {
        draft.difficulty = difficulty;
      }),

    setConfig: (key, value) =>
      set((draft) => {
        (draft as Record<string, unknown>)[key] = value;
      }),
  }))
);

export function getAIDepth(difficulty: string): number {
  return difficultyConfigs[difficulty]?.depth || 4;
}

export function getAITimeLimit(difficulty: string): number {
  return difficultyConfigs[difficulty]?.maxTimeMs || 3000;
}
