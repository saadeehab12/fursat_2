export type ThemeId = 'chai' | 'truck';

export type Person = {
  id?: string;    // Firestore participant document ID (when backed by DB)
  name: string;   // 1..24 chars
  mask: string;   // base64url of bitmask bytes
  u: number;      // minutes since 2026-01-01T00:00:00Z when last updated
};

export type PlanEvent = {
  v: 1;
  id: string;     // 6..16 chars [a-z0-9]
  title: string;  // 1..60 chars
  start: string;  // "YYYY-MM-DD" first day (local calendar date)
  days: number;   // 1..7
  a: number;      // first hour 0..23 (0 = 12 am)
  b: number;      // last hour exclusive 1..24 (24 = 12 am next day), a < b
  theme?: ThemeId;
  people: Person[];
};

export type Win = {
  day: number;    // day index 0..days-1
  start: number;  // first hour 0..23
  end: number;    // exclusive end hour 1..24
  free: number[]; // indexes into people who are free for the whole window
  busy: number[]; // indexes into people who are busy for at least one slot
};

export type DayLabel = {
  index: number;
  iso: string;
  weekdayShort: string;
  weekdayFull: string;
  dayNum: string;
  monthShort: string;
};

export type RecentPlan = {
  id: string;
  title: string;
  start: string;
  days: number;
  a: number;
  b: number;
  theme: ThemeId;
  source: 'db' | 'link';
  savedAt: number;
};
