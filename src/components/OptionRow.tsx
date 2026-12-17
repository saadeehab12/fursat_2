import { dayLabel, fmtRange } from '../lib/dates';
import type { Person, Win } from '../types';

type OptionRowProps = {
  win: Win;
  start: string;
  people: Person[];
};

export function OptionRow({ win, start, people }: OptionRowProps) {
  const day = dayLabel(start, win.day);
  const total = people.length || 1;
  const pct = Math.round((win.free.length / total) * 100);
  const busyNames = win.busy.map((i) => people[i]?.name).filter(Boolean);

  return (
    <div className="option-row p-4 space-y-2">
      <div className="flex items-center justify-between gap-4">
        <div className="min-w-0">
          <p className="font-bold text-sm truncate">
            {day.weekdayShort} {day.dayNum} {day.monthShort} · {fmtRange(win.start, win.end, 'ui')}
          </p>
          <p className="text-xs truncate" style={{ color: 'var(--muted)' }}>
            {busyNames.length === 0
              ? 'Everyone available'
              : `${busyNames.join(', ')} busy`}
          </p>
        </div>

        <span
          className="text-sm font-bold tabular-nums shrink-0"
          style={{ color: 'var(--accent)' }}
        >
          {win.free.length}/{people.length}
        </span>
      </div>

      {/* Availability proportion bar */}
      <div
        className="h-1.5 w-full rounded-full overflow-hidden"
        style={{ backgroundColor: 'var(--bg-subtle)' }}
        aria-hidden="true"
      >
        <div
          className="h-full rounded-full"
          style={{
            width: `${pct}%`,
            backgroundColor: 'var(--accent)',
          }}
        />
      </div>
    </div>
  );
}
