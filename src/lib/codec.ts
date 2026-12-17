import type { Person, PlanEvent } from '../types';
import { isValidIsoDate } from './dates';
import { expectedMaskByteLength, fromBase64Url, toBase64Url } from './slots';

const te = new TextEncoder();
const td = new TextDecoder('utf-8', { fatal: true });

export const MAX_URL_LENGTH = 2000;
export const MAX_LEGACY_PEOPLE = 20;
export const MAX_DB_PEOPLE = 50;

const CONTROL_CHAR_RE = /[\u0000-\u001F\u007F-\u009F\u202A-\u202E\u2066-\u2069]/;
const CONTROL_CHAR_GLOBAL_RE = /[\u0000-\u001F\u007F-\u009F\u202A-\u202E\u2066-\u2069]/g;

export function hasControlChars(s: string): boolean {
  return CONTROL_CHAR_RE.test(s);
}

export function sanitizeText(s: string, maxLen: number): string {
  return s.replace(CONTROL_CHAR_GLOBAL_RE, '').trim().slice(0, maxLen);
}

export function isValidPlanId(id: unknown): id is string {
  return typeof id === 'string' && /^[a-z0-9]{4,16}$/.test(id);
}

export function validatePerson(p: unknown, expectedBytes: number): p is Person {
  if (!p || typeof p !== 'object' || Array.isArray(p)) return false;
  const obj = p as Record<string, unknown>;
  if (typeof obj.name !== 'string') return false;
  const name = obj.name.trim();
  if (name.length < 1 || name.length > 24 || hasControlChars(name)) return false;

  if (typeof obj.mask !== 'string' || !/^[A-Za-z0-9_-]+$/.test(obj.mask)) return false;
  try {
    const bytes = fromBase64Url(obj.mask);
    if (bytes.length !== expectedBytes) return false;
  } catch {
    return false;
  }

  if (typeof obj.u !== 'number' || !Number.isInteger(obj.u) || obj.u < 0 || obj.u > 2147483647) {
    return false;
  }

  return true;
}

export function validateEvent(ev: unknown, maxPeople = MAX_DB_PEOPLE): ev is PlanEvent {
  if (!ev || typeof ev !== 'object' || Array.isArray(ev)) return false;
  const obj = ev as Record<string, unknown>;

  if (obj.v !== 1) return false;
  if (!isValidPlanId(obj.id)) return false;

  if (typeof obj.title !== 'string') return false;
  const title = obj.title.trim();
  if (title.length < 1 || title.length > 60 || hasControlChars(title)) return false;

  if (typeof obj.start !== 'string' || !isValidIsoDate(obj.start)) return false;

  if (typeof obj.days !== 'number' || !Number.isInteger(obj.days) || obj.days < 1 || obj.days > 7) {
    return false;
  }

  if (typeof obj.a !== 'number' || !Number.isInteger(obj.a) || obj.a < 0 || obj.a > 23) {
    return false;
  }

  if (typeof obj.b !== 'number' || !Number.isInteger(obj.b) || obj.b < 1 || obj.b > 24 || obj.a >= obj.b) {
    return false;
  }

  if (obj.theme !== undefined && obj.theme !== 'chai' && obj.theme !== 'truck') {
    return false;
  }

  if (!Array.isArray(obj.people) || obj.people.length > maxPeople) return false;

  const expectedBytes = expectedMaskByteLength(obj.days, obj.a, obj.b);
  for (const person of obj.people) {
    if (!validatePerson(person, expectedBytes)) return false;
  }

  return true;
}

export function encodeEvent(
  ev: PlanEvent
): { ok: true; payload: string } | { ok: false; reason: 'too_long' } {
  const wire: Record<string, unknown> = {
    v: 1,
    i: ev.id,
    t: ev.title,
    s: ev.start,
    n: ev.days,
    a: ev.a,
    b: ev.b,
    p: ev.people.map((p) => [p.name, p.mask, p.u]),
  };
  if (ev.theme) {
    wire.th = ev.theme;
  }
  const bytes = te.encode(JSON.stringify(wire));
  const payload = toBase64Url(bytes);
  if (payload.length + 24 > MAX_URL_LENGTH) {
    return { ok: false, reason: 'too_long' };
  }
  return { ok: true, payload };
}

export function decodeEvent(payload: string): PlanEvent | null {
  try {
    if (!payload || typeof payload !== 'string' || payload.length > MAX_URL_LENGTH) {
      return null;
    }
    const bytes = fromBase64Url(payload);
    const jsonText = td.decode(bytes);
    const parsed: unknown = JSON.parse(jsonText);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return null;
    }

    const raw = parsed as Record<string, unknown>;
    if (!Array.isArray(raw.p)) return null;

    const people: Person[] = [];
    for (const tuple of raw.p) {
      if (!Array.isArray(tuple) || tuple.length !== 3) return null;
      const [name, mask, u] = tuple;
      people.push({
        name: typeof name === 'string' ? name : '',
        mask: typeof mask === 'string' ? mask : '',
        u: typeof u === 'number' ? u : -1,
      });
    }

    const candidate: Record<string, unknown> = {
      v: raw.v,
      id: raw.i,
      title: raw.t,
      start: raw.s,
      days: raw.n,
      a: raw.a,
      b: raw.b,
      people,
    };

    if (raw.th !== undefined) {
      candidate.theme = raw.th;
    }

    if (!validateEvent(candidate, MAX_LEGACY_PEOPLE)) {
      return null;
    }

    return candidate;
  } catch {
    return null;
  }
}

export function extractPayloadFromLink(rawUrl: string): string | null {
  try {
    const trimmed = rawUrl.trim();
    if (!trimmed) return null;
    const match = trimmed.match(/#\/g\/([A-Za-z0-9_-]+)(?=$|[?#&\s])/);
    if (match) return match[1];
    if (/^[A-Za-z0-9_-]{10,}$/.test(trimmed)) return trimmed;
    return null;
  } catch {
    return null;
  }
}

export function extractPlanIdFromLink(rawUrl: string): string | null {
  try {
    const trimmed = rawUrl.trim();
    if (!trimmed) return null;
    const match = trimmed.match(/#\/p\/([a-z0-9]{4,16})(?=$|[?#&\s])/);
    if (match) return match[1];
    return null;
  } catch {
    return null;
  }
}
