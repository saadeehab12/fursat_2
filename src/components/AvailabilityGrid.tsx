import { Check, Eraser, CheckSquare, Star } from 'lucide-react';
import { useEffect, useRef, type KeyboardEvent, type PointerEvent } from 'react';
import { fmtHour, fmtHourCompact, fmtRange } from '../lib/dates';
import type { DayLabel, Win } from '../types';

type AvailabilityGridProps = {
  days: DayLabel[];
  a: number;
  b: number;
  value: boolean[];
  onChange: (next: boolean[]) => void;
  groupCounts?: number[];
  totalPeople?: number;
  bestWin?: Win;
  readOnly?: boolean;
};

export function AvailabilityGrid({
  days,
  a,
  b,
  value,
  onChange,
  groupCounts,
  totalPeople = 0,
  bestWin,
  readOnly = false,
}: AvailabilityGridProps) {
  const H = b - a;
  const paintRef = useRef<boolean | null>(null);
  const valueRef = useRef(value);
  valueRef.current = value;

  useEffect(() => {
    const endPaint = () => {
      paintRef.current = null;
    };
    window.addEventListener('pointerup', endPaint);
    window.addEventListener('pointercancel', endPaint);
    return () => {
      window.removeEventListener('pointerup', endPaint);
      window.removeEventListener('pointercancel', endPaint);
    };
  }, []);

  const setSlot = (index: number, nextState: boolean) => {
    if (readOnly) return;
    if (valueRef.current[index] === nextState) return;
    const copy = [...valueRef.current];
    copy[index] = nextState;
    valueRef.current = copy;
    onChange(copy);
  };

  const toggleDay = (dayIdx: number) => {
    if (readOnly) return;
    const indices: number[] = [];
    for (let s = 0; s < H; s++) {
      indices.push(dayIdx * H + s);
    }
    const allSelected = indices.every((idx) => value[idx]);
    const copy = [...value];
    for (const idx of indices) {
      copy[idx] = !allSelected;
    }
    onChange(copy);
  };

  const toggleHourRow = (hourOffset: number) => {
    if (readOnly) return;
    const indices: number[] = [];
    for (let d = 0; d < days.length; d++) {
      indices.push(d * H + hourOffset);
    }
    const allSelected = indices.every((idx) => value[idx]);
    const copy = [...value];
    for (const idx of indices) {
      copy[idx] = !allSelected;
    }
    onChange(copy);
  };

  const clearAll = () => {
    if (readOnly) return;
    onChange(new Array<boolean>(days.length * H).fill(false));
  };

  const selectAll = () => {
    if (readOnly) return;
    onChange(new Array<boolean>(days.length * H).fill(true));
  };

  const handlePointerDown = (e: PointerEvent<HTMLButtonElement>, idx: number) => {
    if (readOnly) return;
    e.preventDefault();
    const targetState = !value[idx];
    paintRef.current = targetState;
    setSlot(idx, targetState);
  };

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (readOnly || paintRef.current === null) return;
    const el = document
      .elementFromPoint(e.clientX, e.clientY)
      ?.closest('[data-slot-idx]');
    if (el) {
      const idx = Number(el.getAttribute('data-slot-idx'));
      if (!Number.isNaN(idx)) {
        setSlot(idx, paintRef.current);
      }
    }
  };

  const handleKeyDown = (
    e: KeyboardEvent<HTMLButtonElement>,
    dayIdx: number,
    hourOffset: number
  ) => {
    let nextD = dayIdx;
    let nextS = hourOffset;
    if (e.key === 'ArrowRight') nextD = Math.min(days.length - 1, dayIdx + 1);
    else if (e.key === 'ArrowLeft') nextD = Math.max(0, dayIdx - 1);
    else if (e.key === 'ArrowDown') nextS = Math.min(H - 1, hourOffset + 1);
    else if (e.key === 'ArrowUp') nextS = Math.max(0, hourOffset - 1);
    else return;

    e.preventDefault();
    const nextIdx = nextD * H + nextS;
    const target = document.querySelector<HTMLButtonElement>(
      `[data-slot-idx="${nextIdx}"]`
    );
    target?.focus();
  };

  const selectedCount = value.filter(Boolean).length;
  const hours = Array.from({ length: H }, (_, i) => a + i);

  return (
    <div className="space-y-3">
      {/* Toolbar & hint */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span style={{ color: 'var(--muted)' }}>
            Window: <strong style={{ color: 'var(--ink)' }}>{fmtRange(a, b, 'ui')}</strong> · Tap or drag hours
          </span>
          {bestWin && days[bestWin.day] && (
            <span
              className="inline-flex items-center gap-1 font-bold"
              style={{ color: 'var(--accent)' }}
            >
              <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-600 shrink-0" aria-hidden="true" />
              Best: {days[bestWin.day].weekdayShort} {fmtRange(bestWin.start, bestWin.end, 'ui')}
            </span>
          )}
        </div>
        {!readOnly && (
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={selectAll}
              className="inline-flex items-center gap-1 font-semibold hover:underline cursor-pointer"
              style={{ color: 'var(--ink)' }}
            >
              <CheckSquare className="w-3.5 h-3.5" aria-hidden="true" />
              All free
            </button>
            <button
              type="button"
              onClick={clearAll}
              disabled={selectedCount === 0}
              className="inline-flex items-center gap-1 font-semibold hover:underline disabled:opacity-40 cursor-pointer"
              style={{ color: 'var(--muted)' }}
            >
              <Eraser className="w-3.5 h-3.5" aria-hidden="true" />
              Clear ({selectedCount})
            </button>
          </div>
        )}
      </div>

      {/* Scrollable grid wrapper for mobile + 7-day 24/7 support */}
      <div
        className="overflow-x-auto pb-1 -mx-1 px-1"
        onPointerMove={handlePointerMove}
      >
        <div
          className="grid gap-1.5"
          style={{
            minWidth: days.length > 5 ? `${days.length * 58 + 52}px` : '100%',
            gridTemplateColumns: `50px repeat(${days.length}, minmax(48px, 1fr))`,
          }}
        >
          {/* Corner + Day headers */}
          <div className="sticky left-0 z-10" style={{ backgroundColor: 'var(--panel-bg)' }} />
          {days.map((d) => (
            <button
              key={d.iso}
              type="button"
              onClick={() => toggleDay(d.index)}
              title={`Toggle all hours on ${d.weekdayFull}`}
              className="flex flex-col items-center justify-center py-1.5 px-1 rounded-lg hover:opacity-80 cursor-pointer transition-opacity"
              style={{ backgroundColor: 'var(--bg-subtle)', color: 'var(--ink)' }}
            >
              <span className="text-xs font-bold leading-tight">{d.weekdayShort}</span>
              <span className="text-[11px] tabular-nums" style={{ color: 'var(--muted)' }}>
                {d.dayNum} {d.monthShort}
              </span>
            </button>
          ))}

          {/* Hour rows */}
          {hours.map((hour, s) => (
            <div key={hour} className="contents">
              <button
                type="button"
                onClick={() => toggleHourRow(s)}
                title={`Toggle ${fmtHour(hour)} across all days`}
                className="sticky left-0 z-10 flex items-center justify-end pr-2 text-xs font-semibold tabular-nums hover:underline cursor-pointer"
                style={{
                  backgroundColor: 'var(--panel-bg)',
                  color: 'var(--muted)',
                  height: H > 14 ? '38px' : '44px',
                }}
              >
                <span className="hidden sm:inline">{fmtHour(hour)}</span>
                <span className="sm:hidden">{fmtHourCompact(hour)}</span>
              </button>

              {days.map((d) => {
                const idx = d.index * H + s;
                const isSelected = Boolean(value[idx]);
                const count = groupCounts?.[idx] ?? 0;
                const isBest = Boolean(
                  bestWin &&
                    d.index === bestWin.day &&
                    hour >= bestWin.start &&
                    hour < bestWin.end
                );

                return (
                  <button
                    key={`${d.iso}-${hour}`}
                    type="button"
                    data-slot-idx={idx}
                    aria-pressed={isSelected}
                    aria-label={`${d.weekdayFull} ${fmtHour(hour)}, ${
                      isSelected ? 'free' : 'not selected'
                    }${totalPeople > 0 ? `, ${count} of ${totalPeople} free` : ''}${
                      isBest ? ', best shared slot' : ''
                    }`}
                    onPointerDown={(e) => handlePointerDown(e, idx)}
                    onClick={(e) => {
                      if (e.detail === 0) {
                        setSlot(idx, !value[idx]);
                      }
                    }}
                    onKeyDown={(e) => handleKeyDown(e, d.index, s)}
                    className={`slot-cell relative flex items-center justify-center gap-1 text-xs font-bold cursor-pointer ${
                      isBest ? 'z-[2]' : ''
                    }`}
                    style={{
                      height: H > 14 ? '38px' : '44px',
                      boxShadow: isBest
                        ? '0 0 0 2px var(--ink), 0 0 0 4px #F59E0B'
                        : undefined,
                    }}
                  >
                    {isBest && (
                      <Star
                        className="w-3 h-3 fill-amber-400 text-amber-600 shrink-0"
                        aria-hidden="true"
                      />
                    )}
                    {isSelected ? (
                      <>
                        <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
                        {totalPeople > 0 && count > 0 && (
                          <span className="text-[10px] opacity-90 tabular-nums">
                            {count}
                          </span>
                        )}
                      </>
                    ) : totalPeople > 0 && count > 0 ? (
                      <span
                        className="text-[11px] font-medium tabular-nums"
                        style={{ color: 'var(--muted)' }}
                      >
                        {count}/{totalPeople}
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
