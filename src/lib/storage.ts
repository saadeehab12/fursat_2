import type { RecentPlan, ThemeId } from '../types';

export const DEFAULT_THEME: ThemeId = 'chai';

const KEYS = {
  theme: 'fursat:theme:v1',
  name: 'fursat:name:v1',
  recent: 'fursat:recent:v1',
  creatorToken: 'fursat:creatorToken:v1',
  participantCreds: 'fursat:participantCreds:v1',
};

const ALPHANUM = 'abcdefghijklmnopqrstuvwxyz0123456789';
const TOKEN_CHARS = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789_-';

export function randomId(len = 10): string {
  const bytes = new Uint8Array(len);
  crypto.getRandomValues(bytes);
  let out = '';
  for (let i = 0; i < len; i++) {
    out += ALPHANUM[bytes[i] % ALPHANUM.length];
  }
  return out;
}

export function randomToken(len = 24): string {
  const bytes = new Uint8Array(len);
  crypto.getRandomValues(bytes);
  let out = '';
  for (let i = 0; i < len; i++) {
    out += TOKEN_CHARS[bytes[i] % TOKEN_CHARS.length];
  }
  return out;
}

function safeGet(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeSet(key: string, val: string): void {
  try {
    window.localStorage.setItem(key, val);
  } catch {
    // ignore storage quota errors
  }
}

export function loadTheme(): ThemeId {
  try {
    const params = new URLSearchParams(window.location.search);
    const q = params.get('theme');
    if (q === 'chai' || q === 'truck') {
      safeSet(KEYS.theme, q);
      return q;
    }
  } catch {
    // ignore in non-browser test envs
  }
  const saved = safeGet(KEYS.theme);
  if (saved === 'chai' || saved === 'truck') return saved;
  return DEFAULT_THEME;
}

export function saveTheme(theme: ThemeId): void {
  safeSet(KEYS.theme, theme);
  if (typeof document !== 'undefined') {
    document.documentElement.setAttribute('data-theme', theme);
  }
}

export function loadSavedName(): string {
  return safeGet(KEYS.name) || '';
}

export function saveName(name: string): void {
  safeSet(KEYS.name, name.trim().slice(0, 24));
}

export function loadRecentPlans(): RecentPlan[] {
  const raw = safeGet(KEYS.recent);
  if (!raw) return [];
  try {
    const arr = JSON.parse(raw);
    if (!Array.isArray(arr)) return [];
    return arr.filter(
      (item): item is RecentPlan =>
        Boolean(item) &&
        typeof item.id === 'string' &&
        typeof item.title === 'string' &&
        typeof item.start === 'string' &&
        typeof item.days === 'number' &&
        typeof item.a === 'number' &&
        typeof item.b === 'number'
    );
  } catch {
    return [];
  }
}

export function saveRecentPlan(plan: RecentPlan): RecentPlan[] {
  const existing = loadRecentPlans().filter((p) => p.id !== plan.id);
  const next = [plan, ...existing].slice(0, 6);
  safeSet(KEYS.recent, JSON.stringify(next));
  return next;
}

export function getOrCreateCreatorToken(): string {
  const existing = safeGet(KEYS.creatorToken);
  if (existing && /^[a-zA-Z0-9_-]{16,64}$/.test(existing)) {
    return existing;
  }
  const fresh = randomToken(24);
  safeSet(KEYS.creatorToken, fresh);
  return fresh;
}

export type ParticipantCredential = {
  participantId: string;
  ownerKey: string;
};

export function getParticipantCredential(planId: string): ParticipantCredential | null {
  const raw = safeGet(KEYS.participantCreds);
  if (!raw) return null;
  try {
    const map = JSON.parse(raw) as Record<string, ParticipantCredential>;
    const cred = map?.[planId];
    if (
      cred &&
      typeof cred.participantId === 'string' &&
      typeof cred.ownerKey === 'string' &&
      /^[a-zA-Z0-9_-]{6,32}$/.test(cred.participantId) &&
      /^[a-zA-Z0-9_-]{16,64}$/.test(cred.ownerKey)
    ) {
      return cred;
    }
    return null;
  } catch {
    return null;
  }
}

export function saveParticipantCredential(
  planId: string,
  cred: ParticipantCredential
): void {
  let map: Record<string, ParticipantCredential> = {};
  const raw = safeGet(KEYS.participantCreds);
  if (raw) {
    try {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        map = parsed as Record<string, ParticipantCredential>;
      }
    } catch {
      map = {};
    }
  }
  map[planId] = cred;
  safeSet(KEYS.participantCreds, JSON.stringify(map));
}
