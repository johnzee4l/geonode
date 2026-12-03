import { INITIAL_STORE } from '@/data/seed/records';
import type { AuditEntry, Store } from '@/types/domain';

const STORE_KEY = 'gmarinduque.store.v3';
const CREDENTIAL_KEY = 'gmarinduque.credentials.v1';
const SESSION_KEY = 'gmarinduque.session.v1';

let cache: Store | null = null;

const load = (): Store => {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Store;
      if (parsed.version === INITIAL_STORE.version) return parsed;
    }
  } catch {
    // A corrupt or unavailable store falls back to the packaged seed.
  }
  return structuredClone(INITIAL_STORE);
};

export const getStore = (): Store => {
  if (!cache) cache = load();
  return cache;
};

export const persist = () => {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(getStore()));
  } catch {
    // Storage may be full or blocked; the in-memory store remains authoritative.
  }
};

export const mutate = <T,>(fn: (store: Store) => T): T => {
  const store = getStore();
  const result = fn(store);
  persist();
  return result;
};

export const resetStore = () => {
  cache = structuredClone(INITIAL_STORE);
  try {
    localStorage.removeItem(STORE_KEY);
    localStorage.removeItem(CREDENTIAL_KEY);
    localStorage.removeItem(SESSION_KEY);
  } catch {
    // no-op
  }
  persist();
};

export const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export const simulateLatency = (min = 250, max = 900) =>
  wait(min + Math.random() * (max - min));

export async function respond<T>(
  fn: () => T,
  min = 250,
  max = 900
): Promise<T> {
  await simulateLatency(min, max);
  return structuredClone(fn());
}

export const nowISO = () => new Date().toISOString();

export const appendAudit = (actorId: string, action: string, target: string): AuditEntry =>
  mutate((store) => {
    const entry: AuditEntry = {
      id: `aud-${Date.now()}-${Math.floor(Math.random() * 999)}`,
      actorId,
      action,
      target,
      at: nowISO(),
    };
    store.audit.unshift(entry);
    return entry;
  });

export const hashPassword = (password: string) => {
  let h = 5381;
  for (let i = 0; i < password.length; i += 1) {
    h = (h * 33) ^ password.charCodeAt(i);
  }
  return (h >>> 0).toString(36);
};

export const readCredentials = (): Record<string, string> => {
  try {
    return JSON.parse(localStorage.getItem(CREDENTIAL_KEY) ?? '{}') as Record<string, string>;
  } catch {
    return {};
  }
};

export const writeCredential = (email: string, password: string) => {
  try {
    const map = readCredentials();
    map[email.toLowerCase()] = hashPassword(password);
    localStorage.setItem(CREDENTIAL_KEY, JSON.stringify(map));
  } catch {
    // no-op
  }
};

export interface Session {
  token: string;
  userId: string;
  expiresAt: number;
  startedAt: number;
}

export const readSession = (): Session | null => {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as Session;
  } catch {
    return null;
  }
};

export const writeSession = (session: Session | null) => {
  try {
    if (!session) localStorage.removeItem(SESSION_KEY);
    else localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  } catch {
    // no-op
  }
};

export const SESSION_MS = 60 * 60 * 1000;

export class ServiceError extends Error {
  code: string;
  constructor(code: string, message: string) {
    super(message);
    this.code = code;
    this.name = 'ServiceError';
  }
}
