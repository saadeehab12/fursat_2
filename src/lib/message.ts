import type { PlanEvent, Win } from '../types';
import { dayLabel, fmtRange } from './dates';

export function buildWhatsAppMessage(
  ev: PlanEvent,
  url: string,
  best: Win | undefined
): string {
  const N = ev.people.length;
  if (N <= 1 || !best) {
    return `Fursat: ${ev.title}. Tap the hours you are free (24/7), it takes 15 seconds: ${url}`;
  }

  const day = dayLabel(ev.start, best.day);
  const range = fmtRange(best.start, best.end, 'wa');

  if (best.free.length === N) {
    return `Fursat: ${day.weekdayFull} ${range} works for all ${N} of us for "${ev.title}". Confirm? ${url}`;
  }

  const busyNames = best.busy.map((idx) => ev.people[idx]?.name ?? '').filter(Boolean);
  const busyText = busyNames.length > 0 ? ` (${busyNames.join(', ')} busy)` : '';
  return `Fursat: ${day.weekdayFull} ${range} works for ${best.free.length} of ${N}${busyText}. Confirm? ${url}`;
}
