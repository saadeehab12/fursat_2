import { CheckCircle2, Users } from 'lucide-react';
import { dayLabel, fmtRange } from '../lib/dates';
import type { Person, ThemeId, Win } from '../types';
import { Avatar } from './Avatar';

type HeroWindowProps = {
  win: Win;
  start: string;
  people: Person[];
  theme: ThemeId;
};

export function HeroWindow({ win, start, people, theme }: HeroWindowProps) {
  const day = dayLabel(start, win.day);
  const everyone = win.free.length === people.length;
  const busyNames = win.busy.map((i) => people[i]?.name).filter(Boolean);

  return (
    <div className="hero-card p-6 space-y-4">
      <div className="flex items-center justify-between gap-2 text-xs font-bold tracking-wide">
        <span className="inline-flex items-center gap-1.5" style={{ color: 'var(--hero-sub)' }}>
          {everyone ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
          ) : (
            <Users className="w-4 h-4 shrink-0" aria-hidden="true" />
          )}
          {everyone
            ? `All ${people.length} friends free`
            : `${win.free.length} of ${people.length} free`}
        </span>
        <span className="tabular-nums" style={{ color: 'var(--hero-sub)' }}>
          {day.dayNum} {day.monthShort}
        </span>
      </div>

      <div>
        <h3 className="font-display text-2xl sm:text-3xl font-extrabold leading-tight">
          {day.weekdayFull}, {fmtRange(win.start, win.end, 'ui')}
        </h3>
        {!everyone && busyNames.length > 0 && (
          <p className="text-sm mt-1.5" style={{ color: 'var(--hero-sub)' }}>
            Busy: {busyNames.join(', ')}
          </p>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2 pt-1">
        <div
          className={`flex items-center ${theme === 'truck' ? 'gap-1.5' : '-space-x-2'}`}
        >
          {win.free.map((idx) => {
            const p = people[idx];
            if (!p) return null;
            return <Avatar key={`${p.name}-${idx}`} name={p.name} index={idx} />;
          })}
        </div>
        <span className="text-xs font-medium ml-1" style={{ color: 'var(--hero-sub)' }}>
          {win.free.map((i) => people[i]?.name).filter(Boolean).join(', ')}
        </span>
      </div>
    </div>
  );
}
