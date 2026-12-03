import { create } from 'zustand';
import type { User } from '@/types/domain';
import * as auth from '@/services/api/auth';
import type { Session } from '@/services/api/client';
import { extendSession } from '@/services/api/auth';

interface SessionState {
  user: User | null;
  session: Session | null;
  expired: boolean;
  hydrated: boolean;
  bootstrap: () => void;
  signIn: (email: string, password: string) => Promise<User>;
  signOut: () => Promise<void>;
  expire: () => void;
  reauth: (password: string) => Promise<User>;
  updateUser: (patch: Partial<User>) => void;
}

export const useSession = create<SessionState>((set, get) => ({
  user: null,
  session: null,
  expired: false,
  hydrated: false,
  bootstrap: () => {
    const restored = auth.restoreSession();
    if (!restored) {
      set({ hydrated: true, user: null, session: null });
      return;
    }
    set({
      user: restored.user,
      session: restored.session,
      expired: auth.sessionExpired(restored.session),
      hydrated: true,
    });
  },
  signIn: async (email, password) => {
    const { user, session } = await auth.signIn(email, password);
    set({ user, session, expired: false });
    return user;
  },
  signOut: async () => {
    const user = get().user;
    await auth.signOut(user?.id);
    set({ user: null, session: null, expired: false });
  },
  expire: () => set({ expired: true }),
  reauth: async (password) => {
    const email = get().user?.email ?? '';
    const { user, session } = await auth.signIn(email, password);
    set({ user, session, expired: false });
    extendSession(session);
    return user;
  },
  updateUser: (patch) => {
    const user = get().user;
    if (!user) return;
    set({ user: { ...user, ...patch } });
  },
}));

export const isDenr = (user: User | null) =>
  !!user && (user.role === 'denr' || user.role === 'admin');

export const hasFlag = (user: User | null, flag: 'analyst' | 'fieldValidator' | 'projectManager') =>
  !!user && (user.role === 'admin' || user.flags.includes(flag));
