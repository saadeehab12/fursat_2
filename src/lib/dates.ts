import type { DayLabel } from '../types';

const SHORT_DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const FULL_DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const SHORT_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function pad2(n: number): string {
  return n < 10 ? `0${n}` : `${n}`;
}

export function toIsoDate(d: Date): string {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

export function todayIso(now: Date = new Date()): string {
  return toIsoDate(now);
}

export function nextMonday(from: Date = new Date()): string {
  const d = new Date(from.getFullYear(), from.getMonth(), from.getDate());
  const day = d.getDay(); // 0=Sun, 1=Mon
  const delta = day === 1 ? 7 : (8 - day) % 7;
  d.setDate(d.getDate() + delta);
  return toIsoDate(d);
}

export function isValidIsoDate(s: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const [yStr, mStr, dStr] = s.split('-');
  const y = Number(yStr);
  const m = Number(mStr);
  const d = Number(dStr);
  if (m < 1 || m > 12 || d < 1 || d > 31) return false;
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d
  );
}

export function addDaysIso(startIso: string, offset: number): string {
  const [y, m, d] = startIso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + offset));
  return `${dt.getUTCFullYear()}-${pad2(dt.getUTCMonth() + 1)}-${pad2(dt.getUTCDate())}`;
}

export function dayLabel(startIso: string, offset: number): DayLabel {
  const iso = addDaysIso(startIso, offset);
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  const wd = dt.getUTCDay();
  return {
    index: offset,
    iso,
    weekdayShort: SHORT_DAYS[wd],
    weekdayFull: FULL_DAYS[wd],
    dayNum: String(d),
    monthShort: SHORT_MONTHS[m - 1],
  };
}

export function fmtHour(hour: number): string {
  const h = ((hour % 24) + 24) % 24;
  if (h === 0) return '12 am';
  if (h < 12) return `${h} am`;
  if (h === 12) return '12 pm';
  return `${h - 12} pm`;
}

export function fmtHourCompact(hour: number): string {
  const h = ((hour % 24) + 24) % 24;
  if (h === 0) return '12a';
  if (h < 12) return `${h}a`;
  if (h === 12) return '12p';
  return `${h - 12}p`;
}

function period(hour: number): 'am' | 'pm' {
  const h = ((hour % 24) + 24) % 24;
  return h < 12 ? 'am' : 'pm';
}

function hourNum12(hour: number): number {
  const h = ((hour % 24) + 24) % 24;
  if (h === 0 || h === 12) return 12;
  return h > 12 ? h - 12 : h;
}

export function fmtRange(a: number, b: number, mode: 'ui' | 'wa' = 'ui'): string {
  if (a === 0 && b === 24) {
    return mode === 'wa' ? 'all 24 hours' : 'All 24 hours (12 am to 12 am)';
  }
  const sep = mode === 'wa' ? '-' : ' to ';
  const pA = period(a);
  const pB = period(b);
  const nA = hourNum12(a);
  const nB = hourNum12(b);

  if (pA === pB && b !== 24) {
    return `${nA}${sep}${nB} ${pB}`;
  }
  if (b === 24 && pA === 'am') {
    return `${nA} am${sep}12 am`;
  }
  return `${nA} ${pA}${sep}${nB} ${pB}`;
}

const EPOCH_2026_MS = Date.UTC(2026, 0, 1, 0, 0, 0);

export function nowMinutesSince2026(nowMs: number = Date.now()): number {
  const mins = Math.floor((nowMs - EPOCH_2026_MS) / 60000);
  return Math.max(0, mins);
}
