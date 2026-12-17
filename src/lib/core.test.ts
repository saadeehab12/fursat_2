import { describe, expect, it } from 'vitest';
import { decodeEvent, encodeEvent, sanitizeText, validateEvent } from './codec';
import { dayLabel, fmtHour, fmtRange, isValidIsoDate, nextMonday } from './dates';
import { DEMO_247_EVENT, DEMO_EVENT } from './demo';
import { mergeEvents } from './merge';
import { buildWhatsAppMessage } from './message';
import { expectedMaskByteLength, maskToSlots, slotsToMask } from './slots';
import { bestWindows } from './windows';

describe('dates (24/7)', () => {
  it('computes nextMonday correctly for Monday and other weekdays', () => {
    expect(nextMonday(new Date(2026, 11, 14))).toBe('2026-12-21'); // Monday -> +7
    expect(nextMonday(new Date(2026, 11, 15))).toBe('2026-12-21'); // Tuesday -> +6
    expect(nextMonday(new Date(2026, 11, 13))).toBe('2026-12-14'); // Sunday -> +1
  });

  it('validates real calendar dates and rejects invalid ones', () => {
    expect(isValidIsoDate('2026-12-17')).toBe(true);
    expect(isValidIsoDate('2024-02-29')).toBe(true); // leap year
    expect(isValidIsoDate('2026-02-29')).toBe(false); // non-leap year
    expect(isValidIsoDate('2026-02-30')).toBe(false);
    expect(isValidIsoDate('2026-13-01')).toBe(false);
    expect(isValidIsoDate('not-a-date')).toBe(false);
  });

  it('formats 24/7 hours and ranges cleanly', () => {
    expect(fmtHour(0)).toBe('12 am');
    expect(fmtHour(5)).toBe('5 am');
    expect(fmtHour(12)).toBe('12 pm');
    expect(fmtHour(17)).toBe('5 pm');
    expect(fmtHour(23)).toBe('11 pm');
    expect(fmtHour(24)).toBe('12 am');

    expect(fmtRange(17, 19, 'wa')).toBe('5-7 pm');
    expect(fmtRange(11, 13, 'wa')).toBe('11 am-1 pm');
    expect(fmtRange(12, 14, 'wa')).toBe('12-2 pm');
    expect(fmtRange(0, 5, 'wa')).toBe('12-5 am');
    expect(fmtRange(0, 24, 'ui')).toBe('All 24 hours (12 am to 12 am)');
  });

  it('generates accurate day labels across month/year boundary', () => {
    const d0 = dayLabel('2026-12-30', 0);
    const d2 = dayLabel('2026-12-30', 2);
    expect(d0.weekdayFull).toBe('Wednesday');
    expect(d2.iso).toBe('2027-01-01');
    expect(d2.weekdayFull).toBe('Friday');
  });
});

describe('slots bitmask', () => {
  it('roundtrips bitmasks of various lengths including 24/7 7-day (168 slots)', () => {
    const lengths = [1, 8, 9, 36, 98, 168];
    for (const len of lengths) {
      const slots = Array.from({ length: len }, (_, i) => i % 3 === 0 || i === len - 1);
      const mask = slotsToMask(slots);
      const decoded = maskToSlots(mask, len);
      expect(decoded).toEqual(slots);
    }
    expect(expectedMaskByteLength(7, 0, 24)).toBe(21);
  });
});

describe('codec & validation', () => {
  it('encodes and decodes DEMO_EVENT identically', () => {
    const enc = encodeEvent(DEMO_EVENT);
    expect(enc.ok).toBe(true);
    if (!enc.ok) return;
    const dec = decodeEvent(enc.payload);
    expect(dec).toEqual(DEMO_EVENT);
  });

  it('supports 24/7 events (a=0, b=24, 7 days)', () => {
    const full247 = { ...DEMO_247_EVENT, days: 7, a: 0, b: 24, people: [] };
    expect(validateEvent(full247)).toBe(true);
    const enc = encodeEvent(full247);
    expect(enc.ok).toBe(true);
    if (enc.ok) {
      expect(decodeEvent(enc.payload)).toEqual(full247);
    }
  });

  it('rejects tampered payloads, invalid dates, wrong mask lengths, and bad hours without throwing', () => {
    expect(decodeEvent('')).toBeNull();
    expect(decodeEvent('!!!not-base64!!!')).toBeNull();
    expect(decodeEvent('e30')).toBeNull();

    expect(validateEvent({ ...DEMO_EVENT, v: 2 })).toBe(false);
    expect(validateEvent({ ...DEMO_EVENT, start: '2026-02-30' })).toBe(false);
    expect(validateEvent({ ...DEMO_EVENT, days: 8 })).toBe(false);
    expect(validateEvent({ ...DEMO_EVENT, a: -1 })).toBe(false);
    expect(validateEvent({ ...DEMO_EVENT, b: 25 })).toBe(false);
    expect(validateEvent({ ...DEMO_EVENT, a: 18, b: 18 })).toBe(false);
    expect(validateEvent({ ...DEMO_EVENT, title: '' })).toBe(false);
    expect(validateEvent({ ...DEMO_EVENT, title: 'A'.repeat(61) })).toBe(false);
    expect(
      validateEvent({
        ...DEMO_EVENT,
        people: [{ name: 'BadMask', mask: 'AA', u: 10 }],
      })
    ).toBe(false);
  });

  it('returns too_long when payload exceeds MAX_URL_LENGTH', () => {
    const big = {
      ...DEMO_EVENT,
      days: 7,
      a: 0,
      b: 24,
      people: Array.from({ length: 45 }, (_, i) => ({
        name: `Participant_${i}`,
        mask: slotsToMask(new Array(168).fill(true)),
        u: 500000 + i,
      })),
    };
    const res = encodeEvent(big);
    expect(res).toEqual({ ok: false, reason: 'too_long' });
  });

  it('strips control characters cleanly', () => {
    expect(sanitizeText('  Ali\x00\u202E  ', 24)).toBe('Ali');
  });
});

describe('bestWindows algorithm', () => {
  it('produces exact 3 expected windows for DEMO_EVENT', () => {
    const wins = bestWindows(DEMO_EVENT);
    expect(wins).toHaveLength(3);
    expect(wins[0]).toMatchObject({ day: 3, start: 17, end: 19, free: [0, 1, 2, 3, 4], busy: [] });
    expect(wins[1]).toMatchObject({ day: 5, start: 15, end: 17, free: [0, 1, 2, 4], busy: [3] });
    expect(wins[2]).toMatchObject({ day: 4, start: 16, end: 17, free: [0, 1, 2, 3], busy: [4] });
  });

  it('finds 24/7 midnight-to-early-morning shared windows in DEMO_247_EVENT', () => {
    const wins = bestWindows(DEMO_247_EVENT);
    expect(wins.length).toBeGreaterThanOrEqual(2);
    expect(wins[0]).toMatchObject({ day: 1, start: 0, end: 2, free: [0, 1, 2] });
    expect(wins[1]).toMatchObject({ day: 2, start: 1, end: 3, free: [0, 1, 2] });
  });

  it('handles empty plan and nobody free', () => {
    expect(bestWindows({ ...DEMO_EVENT, people: [] })).toEqual([]);
    const emptyMask = slotsToMask(new Array(36).fill(false));
    expect(
      bestWindows({
        ...DEMO_EVENT,
        people: [{ name: 'A', mask: emptyMask, u: 1 }],
      })
    ).toEqual([]);
  });
});

describe('mergeEvents & WhatsApp message', () => {
  it('merges same plan keeping newer u per lowercase name', () => {
    const p1 = { ...DEMO_EVENT, people: [DEMO_EVENT.people[0], { ...DEMO_EVENT.people[1], u: 10 }] };
    const p2 = {
      ...DEMO_EVENT,
      people: [
        { ...DEMO_EVENT.people[1], name: 'maryam', u: 999999 },
        DEMO_EVENT.people[2],
      ],
    };
    const merged = mergeEvents(p1, p2);
    expect('error' in merged).toBe(false);
    if (!('error' in merged)) {
      expect(merged.people).toHaveLength(3);
      const maryam = merged.people.find((p) => p.name.toLowerCase() === 'maryam');
      expect(maryam?.u).toBe(999999);
    }
  });

  it('returns different_plan when geometry mismatches', () => {
    expect(mergeEvents(DEMO_EVENT, DEMO_247_EVENT)).toEqual({ error: 'different_plan' });
  });

  it('formats all WhatsApp message templates', () => {
    const wins = bestWindows(DEMO_EVENT);
    const allFree = buildWhatsAppMessage(DEMO_EVENT, 'https://fursat.app/#/p/demo01', wins[0]);
    expect(allFree).toContain('Thursday 5-7 pm works for all 5 of us');

    const partial = buildWhatsAppMessage(DEMO_EVENT, 'https://fursat.app/#/p/demo01', wins[1]);
    expect(partial).toContain('4 of 5 (Hira busy)');

    const invite = buildWhatsAppMessage({ ...DEMO_EVENT, people: [] }, 'https://fursat.app/#/p/demo01', undefined);
    expect(invite).toContain('Tap the hours you are free (24/7)');
  });
});
