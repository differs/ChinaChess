import { create } from 'zustand';

interface Toast {
  id: string;
  type: 'success' | 'error' | 'warning' | 'info';
  message: string;
  duration?: number;
}

interface Modal {
  id: string;
  component: React.ReactNode;
  props?: Record<string, unknown>;
}

interface UIState {
  theme: 'light' | 'dark' | 'system';
  toasts: Toast[];
  modals: Modal[];
  sidebarOpen: boolean;
  fullscreen: boolean;
  showTutorial: boolean;
  hasSeenTutorial: boolean;
  loading: boolean;
  loadingMessage: string;
  setTheme: (theme: 'light' | 'dark' | 'system') => void;
  toggleTheme: () => void;
  showToast: (toast: Omit<Toast, 'id'>) => void;
  removeToast: (id: string) => void;
  openModal: (id: string, component: React.ReactNode, props?: Record<string, unknown>) => void;
  closeModal: (id: string) => void;
  toggleSidebar: () => void;
  setFullscreen: (fullscreen: boolean) => void;
  setLoading: (loading: boolean, message?: string) => void;
  setShowTutorial: (show: boolean) => void;
  setHasSeenTutorial: (seen: boolean) => void;
}

const STORAGE_KEY = 'china-chess-ui';

function getInitialState() {
  if (typeof window === 'undefined') {
    return {
      theme: 'light' as const,
      showTutorial: true,
      hasSeenTutorial: false,
    };
  }

  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved) {
    try {
      const parsed = JSON.parse(saved);
      return {
        theme: (parsed.theme as 'light' | 'dark' | 'system') || 'light',
        showTutorial: parsed.hasSeenTutorial ? false : true,
        hasSeenTutorial: parsed.hasSeenTutorial || false,
      };
    } catch {
      return {
        theme: 'light' as const,
        showTutorial: true,
        hasSeenTutorial: false,
      };
    }
  }

  return {
    theme: 'light' as const,
    showTutorial: true,
    hasSeenTutorial: false,
  };
}

const initialState = getInitialState();

export const useUIStore = create<UIState>((set, get) => ({
  theme: initialState.theme,
  toasts: [],
  modals: [],
  sidebarOpen: true,
  fullscreen: false,
  showTutorial: initialState.showTutorial,
  hasSeenTutorial: initialState.hasSeenTutorial,
  loading: false,
  loadingMessage: '',

  setTheme: (theme) => {
    if (theme === 'system') {
      const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      document.documentElement.classList.toggle('dark', prefersDark);
    } else {
      document.documentElement.classList.toggle('dark', theme === 'dark');
    }
    set({ theme });
  },

  toggleTheme: () => {
    const { theme } = get();
    const newTheme = theme === 'light' ? 'dark' : 'light';
    get().setTheme(newTheme);
  },

  showToast: (toast) => {
    const id = `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    const newToast = { ...toast, id };
    set((state) => ({
      toasts: [...state.toasts, newToast],
    }));

    setTimeout(() => {
      get().removeToast(id);
    }, toast.duration || 3000);
  },

  removeToast: (id) =>
    set((state) => ({
      toasts: state.toasts.filter((t) => t.id !== id),
    })),

  openModal: (id, component, props) =>
    set((state) => ({
      modals: [...state.modals, { id, component, props }],
    })),

  closeModal: (id) =>
    set((state) => ({
      modals: state.modals.filter((m) => m.id !== id),
    })),

  toggleSidebar: () =>
    set((state) => ({
      sidebarOpen: !state.sidebarOpen,
    })),

  setFullscreen: (fullscreen) =>
    set(() => ({
      fullscreen,
    })),

  setLoading: (loading, message) =>
    set(() => ({
      loading,
      loadingMessage: message || '',
    })),

  setShowTutorial: (show) => {
    set({ showTutorial: show });
    saveState(get());
  },

  setHasSeenTutorial: (seen) => {
    set({ hasSeenTutorial: seen, showTutorial: !seen });
    saveState(get());
  },
}));

function saveState(state: UIState) {
  if (typeof window !== 'undefined') {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      theme: state.theme,
      hasSeenTutorial: state.hasSeenTutorial,
    }));
  }
}
