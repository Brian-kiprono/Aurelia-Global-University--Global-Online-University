import { create } from 'zustand';
import { UNIVERSITY_DEFAULTS } from '../config/university';
import type { UniversityDatabaseSnapshot } from '../data/seedData';
import { universityService } from '../services/universityService';
import type { UserProfile, UserRole } from '../types/domain';

export interface ToastMessage {
  id: string;
  kind: 'success' | 'error' | 'info';
  title: string;
  description?: string;
}

interface AppState {
  initialized: boolean;
  loading: boolean;
  snapshot: UniversityDatabaseSnapshot | null;
  currentUser: UserProfile | null;
  theme: 'light' | 'dark';
  uiLanguage: 'en' | 'es' | 'fr';
  toasts: ToastMessage[];
  bootstrap: () => Promise<void>;
  refreshData: () => Promise<void>;
  setTheme: (theme: 'light' | 'dark') => void;
  toggleTheme: () => void;
  setUiLanguage: (lang: 'en' | 'es' | 'fr') => void;
  pushToast: (toast: Omit<ToastMessage, 'id'>) => void;
  dismissToast: (id: string) => void;
  signInDemo: (role: UserRole) => Promise<UserProfile>;
  signIn: (email: string, password: string) => Promise<UserProfile>;
  signUp: (params: { fullName: string; email: string; password: string }) => Promise<UserProfile>;
  signOut: () => Promise<void>;
  resetDemoDatabase: () => Promise<void>;
}

function applyThemeClass(theme: 'light' | 'dark'): void {
  if (typeof document === 'undefined') return;
  document.documentElement.classList.toggle('dark', theme === 'dark');
  try {
    localStorage.setItem('aurelia_theme_pref', theme);
  } catch {
    // ignore
  }
}

function getInitialTheme(): 'light' | 'dark' {
  if (typeof window === 'undefined') return 'light';
  try {
    const saved = localStorage.getItem('aurelia_theme_pref');
    if (saved === 'dark' || saved === 'light') return saved;
  } catch {
    // ignore
  }
  return 'light';
}

export const useAppStore = create<AppState>((set, get) => ({
  initialized: false,
  loading: true,
  snapshot: null,
  currentUser: null,
  theme: getInitialTheme(),
  uiLanguage: 'en',
  toasts: [],

  bootstrap: async () => {
    const theme = get().theme;
    applyThemeClass(theme);
    set({ loading: true });
    try {
      const [snapshot, currentUser] = await Promise.all([
        universityService.getSnapshot(),
        universityService.restoreSession(),
      ]);
      if (typeof document !== 'undefined') {
        document.title = `${snapshot.settings.universityName || UNIVERSITY_DEFAULTS.universityName}`;
      }
      set({ snapshot, currentUser, initialized: true, loading: false });
    } catch {
      set({ initialized: true, loading: false });
    }
  },

  refreshData: async () => {
    const [snapshot, currentUser] = await Promise.all([
      universityService.getSnapshot(),
      universityService.restoreSession(),
    ]);
    set({ snapshot, currentUser });
  },

  setTheme: (theme) => {
    applyThemeClass(theme);
    set({ theme });
  },

  toggleTheme: () => {
    const next = get().theme === 'light' ? 'dark' : 'light';
    applyThemeClass(next);
    set({ theme: next });
  },

  setUiLanguage: (uiLanguage) => set({ uiLanguage }),

  pushToast: (toast) => {
    const id = crypto.randomUUID();
    set((s) => ({ toasts: [...s.toasts, { ...toast, id }] }));
    setTimeout(() => {
      set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) }));
    }, 5000);
  },

  dismissToast: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),

  signInDemo: async (role) => {
    const user = await universityService.signInDemoRole(role);
    const snapshot = await universityService.getSnapshot();
    set({ currentUser: user, snapshot });
    return user;
  },

  signIn: async (email, password) => {
    const user = await universityService.signInWithEmail(email, password);
    const snapshot = await universityService.getSnapshot();
    set({ currentUser: user, snapshot });
    return user;
  },

  signUp: async (params) => {
    const user = await universityService.signUpWithEmail(params);
    const snapshot = await universityService.getSnapshot();
    set({ currentUser: user, snapshot });
    return user;
  },

  signOut: async () => {
    await universityService.signOut();
    set({ currentUser: null });
  },

  resetDemoDatabase: async () => {
    const snapshot = await universityService.resetLocalDemoDatabase();
    const currentUser = await universityService.restoreSession();
    set({ snapshot, currentUser });
  },
}));
