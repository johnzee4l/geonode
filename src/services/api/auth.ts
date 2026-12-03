import type { User } from '@/types/domain';
import { SEEDED_ACCESS_PHRASE } from '@/data/seed/people';
import {
  SESSION_MS,
  ServiceError,
  appendAudit,
  getStore,
  hashPassword,
  mutate,
  readCredentials,
  readSession,
  respond,
  simulateLatency,
  writeSession,
  type Session,
} from './client';

const credentials = () => readCredentials();

export async function signIn(email: string, password: string) {
  await simulateLatency(500, 1100);
  const normalised = email.trim().toLowerCase();
  const user = getStore().users.find((u) => u.email.toLowerCase() === normalised);
  if (!user) throw new ServiceError('invalid-credentials', 'Email or password is incorrect.');
  const stored = credentials()[normalised];
  const valid = stored
    ? stored === hashPassword(password)
    : password === SEEDED_ACCESS_PHRASE;
  if (!valid) throw new ServiceError('invalid-credentials', 'Email or password is incorrect.');
  if (user.role !== 'denr' && user.role !== 'admin')
    throw new ServiceError(
      'not-staff',
      'The workspace is limited to DENR-PENRO accounts. Public pages need no sign-in.'
    );
  if (!user.active)
    throw new ServiceError('inactive', 'This account is not active. Contact the administrator.');
  const now = Date.now();
  const session: Session = {
    token: crypto.randomUUID(),
    userId: user.id,
    expiresAt: now + SESSION_MS,
    startedAt: now,
  };
  writeSession(session);
  appendAudit(user.id, 'Signed in', 'Session');
  return { user, session };
}

export const restoreSession = (): { session: Session; user: User } | null => {
  const session = readSession();
  if (!session) return null;
  const user = getStore().users.find((u) => u.id === session.userId);
  if (!user || !user.active) {
    writeSession(null);
    return null;
  }
  return { session, user };
};

export const sessionExpired = (session: Session | null) =>
  !!session && Date.now() >= session.expiresAt;

export const extendSession = (session: Session) => {
  const next = { ...session, expiresAt: Date.now() + SESSION_MS };
  writeSession(next);
  return next;
};

export async function signOut(userId?: string) {
  await simulateLatency(150, 350);
  writeSession(null);
  if (userId) appendAudit(userId, 'Signed out', 'Session');
}

export async function reauthenticate(email: string, password: string) {
  return signIn(email, password);
}

export async function requestAccountRecovery(email: string) {
  await respond(() => ({ accepted: true, email }), 600, 1200);
}

export async function updateProfile(userId: string, patch: Partial<User>) {
  return respond(
    () =>
      mutate((s) => {
        const user = s.users.find((u) => u.id === userId);
        if (!user) throw new ServiceError('not-found', 'Account not found.');
        Object.assign(user, patch);
        return user;
      }),
    350,
    650
  );
}
