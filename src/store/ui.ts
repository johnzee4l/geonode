import { create } from 'zustand';
import type { Language } from '@/types/domain';
import { currentLanguage, setLanguage } from '@/i18n';

type Theme = 'dark' | 'light';

export interface Toast {
  id: string;
  message: string;
  kind: 'success' | 'error' | 'info';
}

interface UiState {
  theme: Theme;
  reducedMotion: boolean;
  language: Language;
  commandOpen: boolean;
  toasts: Toast[];
  setTheme: (theme: Theme) => void;
  toggleTheme: () => void;
  setReducedMotion: (value: boolean) => void;
  setLanguage: (language: Language) => void;
  openCommand: () => void;
  closeCommand: () => void;
  toast: (message: string, kind?: Toast['kind']) => void;
  dismissToast: (id: string) => void;
}

const readTheme = (): Theme => {
  try {
    const stored = localStorage.getItem('gmarinduque.theme');
    return stored === 'light' ? 'light' : 'dark';
  } catch {
    return 'dark';
  }
};

const readMotion = () => {
  try {
    return localStorage.getItem('gmarinduque.motion') === 'reduced';
  } catch {
    return false;
  }
};

export const useUi = create<UiState>((set, get) => ({
  theme: readTheme(),
  reducedMotion: readMotion(),
  language: currentLanguage(),
  commandOpen: false,
  toasts: [],
  setTheme: (theme) => {
    set({ theme });
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem('gmarinduque.theme', theme);
    } catch {
      // no-op
    }
  },
  toggleTheme: () => get().setTheme(get().theme === 'dark' ? 'light' : 'dark'),
  setReducedMotion: (value) => {
    set({ reducedMotion: value });
    document.documentElement.dataset.motion = value ? 'reduced' : 'full';
    try {
      localStorage.setItem('gmarinduque.motion', value ? 'reduced' : 'full');
    } catch {
      // no-op
    }
  },
  setLanguage: (language) => {
    setLanguage(language);
    set({ language });
  },
  openCommand: () => set({ commandOpen: true }),
  closeCommand: () => set({ commandOpen: false }),
  toast: (message, kind = 'info') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    set({ toasts: [...get().toasts, { id, message, kind }] });
    window.setTimeout(() => {
      set({ toasts: get().toasts.filter((t) => t.id !== id) });
    }, 5000);
  },
  dismissToast: (id) => set({ toasts: get().toasts.filter((t) => t.id !== id) }),
}));

export const applyStoredPreferences = () => {
  document.documentElement.dataset.theme = useUi.getState().theme;
  document.documentElement.dataset.motion = useUi.getState().reducedMotion ? 'reduced' : 'full';
};
