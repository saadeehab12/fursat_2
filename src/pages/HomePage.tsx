import { ArrowRight, Calendar, Clock, Link2, Loader2, Sparkles } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { fmtHour, fmtRange, todayIso } from '../lib/dates';
import { navigate } from '../router';
import { THEMES } from '../themes';
import type { RecentPlan, ThemeId } from '../types';

type HomePageProps = {
  theme: ThemeId;
  recentPlans: RecentPlan[];
  onPlanCreated: (plan: RecentPlan) => void;
  onToast: (text: string, tone?: 'success' | 'error' | 'info') => void;
};

const QUICK_TITLES = [
  'Chai & catch-up',
  'Quiz prep',
  'Late-night food run',
  'Weekend cricket',
];

const HOUR_PRESETS = [
  { label: 'All 24 hours', a: 0, b: 24 },
  { label: 'Daytime (9a–6p)', a: 9, b: 18 },
  { label: 'Evening (5p–12a)', a: 17, b: 24 },
  { label: 'Late night (12a–6a)', a: 0, b: 6 },
];

export function HomePage({
  theme,
  recentPlans,
  onPlanCreated,
  onToast,
}: HomePageProps) {
  const copy = THEMES[theme];
  const minDate = todayIso();

  const [title, setTitle] = useState('');
  const [start, setStart] = useState(minDate);
  const [days, setDays] = useState(7);
  const [hourA, setHourA] = useState(0);
  const [hourB, setHourB] = useState(24);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    const trimmed = title.trim();
    if (!trimmed) {
      setErrorMsg('Please give your plan a short name (e.g. Chai & catch-up).');
      return;
    }
    if (hourA >= hourB) {
      setErrorMsg('End hour must be after start hour.');
      return;
    }

    setSubmitting(true);
    try {
      const { createPlanInDb } = await import('../lib/planStore');
      const created = await createPlanInDb({
        title: trimmed,
        start,
        days,
        a: hourA,
        b: hourB,
        theme,
      });

      onPlanCreated({
        id: created.id,
        title: created.title,
        start: created.start,
        days: created.days,
        a: created.a,
        b: created.b,
        theme,
        source: 'db',
        savedAt: Date.now(),
      });

      onToast('Live plan created! Mark your hours and share the link.', 'success');
      navigate(`/p/${created.id}`);
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Could not create plan right now. Please try again.';
      setErrorMsg(msg);
      onToast('Could not create plan — check your connection.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const totalSlots = days * Math.max(0, hourB - hourA);

  return (
    <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-12 space-y-16">
      {/* Above-the-fold Hero + Live Plan Builder */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
        {/* Left: Editorial Value Proposition & Quick Demos */}
        <div className="lg:col-span-6 space-y-6 pt-2">
          <div className="space-y-4">
            <p className="text-xs font-bold tracking-wider uppercase" style={{ color: 'var(--accent)' }}>
              24/7 Group Availability · Free Live Sync
            </p>
            <h1
              className="font-display font-extrabold tracking-tight leading-[1.08]"
              style={{ fontSize: 'clamp(2.25rem, 4vw, 3.4rem)' }}
            >
              {copy.heroTitle}
            </h1>
            <p className="text-base sm:text-lg leading-relaxed max-w-xl" style={{ color: 'var(--muted)' }}>
              {copy.heroSubtitle}
            </p>
          </div>

          {/* Demo buttons */}
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => navigate('/demo')}
              className="btn-secondary px-4 py-2.5 text-sm font-bold inline-flex items-center gap-2 cursor-pointer"
            >
              <Sparkles className="w-4 h-4 shrink-0" aria-hidden="true" />
              See 5-friend Quiz Demo
            </button>
            <button
              type="button"
              onClick={() => navigate('/demo-247')}
              className="px-4 py-2.5 text-sm font-bold underline underline-offset-4 cursor-pointer"
              style={{ color: 'var(--ink)' }}
            >
              Try 24/7 Night Chai Demo
            </button>
          </div>

          {/* Recent plans (persisted in localStorage) */}
          {recentPlans.length > 0 && (
            <div className="pt-4 border-t space-y-3" style={{ borderColor: 'rgba(120,100,80,0.2)' }}>
              <h2 className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--muted)' }}>
                Your recent plans
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {recentPlans.slice(0, 4).map((rp) => (
                  <button
                    key={rp.id}
                    type="button"
                    onClick={() => navigate(`/p/${rp.id}`)}
                    className="option-row p-3.5 text-left hover:opacity-90 cursor-pointer flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="font-bold text-sm truncate">{rp.title}</p>
                      <p className="text-xs tabular-nums truncate" style={{ color: 'var(--muted)' }}>
                        {rp.start} · {rp.days}d · {fmtRange(rp.a, rp.b, 'wa')}
                      </p>
                    </div>
                    <ArrowRight className="w-4 h-4 shrink-0" style={{ color: 'var(--accent)' }} aria-hidden="true" />
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right: Interactive Create Plan Form */}
        <div className="lg:col-span-6">
          <div className="surface-panel p-6 sm:p-8 space-y-6">
            <div className="space-y-1">
              <p
                className="font-urdu text-lg font-bold"
                lang="ur"
                dir="rtl"
                style={{ color: 'var(--accent)', textAlign: 'left' }}
              >
                {copy.createUrdu}
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold">
                {copy.createHeading}
              </h2>
              <p className="text-sm" style={{ color: 'var(--muted)' }}>
                {copy.createSubtitle}
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5" noValidate>
              {/* Plan Title */}
              <div className="space-y-2">
                <label htmlFor="plan-title" className="block text-sm font-bold">
                  What’s the plan?
                </label>
                <input
                  id="plan-title"
                  type="text"
                  maxLength={60}
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Friday night Quetta chai"
                  className="w-full px-3.5 py-2.5 text-base font-medium rounded-xl"
                  style={{
                    backgroundColor: 'var(--row-bg)',
                    border: 'var(--row-border)',
                    color: 'var(--ink)',
                  }}
                />
                <div className="flex flex-wrap gap-1.5 pt-0.5">
                  {QUICK_TITLES.map((sample) => (
                    <button
                      key={sample}
                      type="button"
                      onClick={() => setTitle(sample)}
                      className="px-2.5 py-1 text-xs font-semibold rounded-lg cursor-pointer transition-opacity hover:opacity-80"
                      style={{
                        backgroundColor: 'var(--bg-subtle)',
                        color: 'var(--ink)',
                      }}
                    >
                      {sample}
                    </button>
                  ))}
                </div>
              </div>

              {/* Start Date & Days */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label htmlFor="plan-start" className="block text-sm font-bold">
                    Start date (any day)
                  </label>
                  <input
                    id="plan-start"
                    type="date"
                    min={minDate}
                    required
                    value={start}
                    onChange={(e) => setStart(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm font-semibold rounded-xl tabular-nums"
                    style={{
                      backgroundColor: 'var(--row-bg)',
                      border: 'var(--row-border)',
                      color: 'var(--ink)',
                    }}
                  />
                </div>

                <div className="space-y-1.5">
                  <span className="block text-sm font-bold">How many days?</span>
                  <div role="group" aria-label="Number of days" className="grid grid-cols-7 gap-1">
                    {[1, 2, 3, 4, 5, 6, 7].map((d) => {
                      const active = days === d;
                      return (
                        <button
                          key={d}
                          type="button"
                          aria-pressed={active}
                          onClick={() => setDays(d)}
                          className="h-10 text-sm font-bold rounded-lg tabular-nums cursor-pointer"
                          style={{
                            backgroundColor: active ? 'var(--accent)' : 'var(--bg-subtle)',
                            color: active ? 'var(--accent-ink)' : 'var(--ink)',
                            border: active ? 'var(--btn-border)' : '1px solid transparent',
                          }}
                        >
                          {d}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* 24/7 Hours Range */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold">Hours (24/7 anytime)</span>
                  <span className="text-xs font-medium tabular-nums" style={{ color: 'var(--muted)' }}>
                    {totalSlots} hourly slots
                  </span>
                </div>

                {/* Quick Presets */}
                <div className="flex flex-wrap gap-1.5">
                  {HOUR_PRESETS.map((preset) => {
                    const active = hourA === preset.a && hourB === preset.b;
                    return (
                      <button
                        key={preset.label}
                        type="button"
                        aria-pressed={active}
                        onClick={() => {
                          setHourA(preset.a);
                          setHourB(preset.b);
                        }}
                        className="px-2.5 py-1.5 text-xs font-bold rounded-lg cursor-pointer"
                        style={{
                          backgroundColor: active ? 'var(--ink)' : 'var(--bg-subtle)',
                          color: active ? 'var(--panel-bg)' : 'var(--ink)',
                        }}
                      >
                        {preset.label}
                      </button>
                    );
                  })}
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="hour-from" className="block text-xs font-semibold mb-1" style={{ color: 'var(--muted)' }}>
                      From
                    </label>
                    <select
                      id="hour-from"
                      value={hourA}
                      onChange={(e) => {
                        const nextA = Number(e.target.value);
                        setHourA(nextA);
                        if (hourB <= nextA) setHourB(Math.min(24, nextA + 1));
                      }}
                      className="w-full px-3 py-2.5 text-sm font-semibold rounded-xl"
                      style={{
                        backgroundColor: 'var(--row-bg)',
                        border: 'var(--row-border)',
                        color: 'var(--ink)',
                      }}
                    >
                      {Array.from({ length: 24 }, (_, h) => (
                        <option key={h} value={h}>
                          {fmtHour(h)}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="hour-to" className="block text-xs font-semibold mb-1" style={{ color: 'var(--muted)' }}>
                      To
                    </label>
                    <select
                      id="hour-to"
                      value={hourB}
                      onChange={(e) => setHourB(Number(e.target.value))}
                      className="w-full px-3 py-2.5 text-sm font-semibold rounded-xl"
                      style={{
                        backgroundColor: 'var(--row-bg)',
                        border: 'var(--row-border)',
                        color: 'var(--ink)',
                      }}
                    >
                      {Array.from({ length: 24 - hourA }, (_, idx) => {
                        const h = hourA + 1 + idx;
                        return (
                          <option key={h} value={h}>
                            {h === 24 ? '12 am (next day)' : fmtHour(h)}
                          </option>
                        );
                      })}
                    </select>
                  </div>
                </div>
              </div>

              {errorMsg && (
                <p
                  role="alert"
                  className="text-sm font-semibold px-3 py-2 rounded-lg"
                  style={{ backgroundColor: '#FEE2E2', color: '#991B1B' }}
                >
                  {errorMsg}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="btn-primary w-full py-3.5 px-5 text-base font-bold inline-flex items-center justify-center gap-2.5 cursor-pointer disabled:opacity-60"
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" />
                    Creating live link in database...
                  </>
                ) : (
                  <>
                    Create live plan link
                    <ArrowRight className="w-5 h-5" aria-hidden="true" />
                  </>
                )}
              </button>
            </form>
          </div>
        </div>
      </section>

      {/* How It Works Section */}
      <section
        id="how-it-works"
        className="pt-10 border-t space-y-8"
        style={{ borderColor: 'rgba(120, 100, 80, 0.22)' }}
      >
        <div className="max-w-2xl space-y-1">
          <h2 className="font-display text-2xl sm:text-3xl font-extrabold">
            Three steps from group chat chaos to confirmed time
          </h2>
          <p className="text-sm sm:text-base" style={{ color: 'var(--muted)' }}>
            No accounts, no app downloads, and everyone sees updates live on the same link.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="surface-panel p-6 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold tabular-nums" style={{ color: 'var(--accent)' }}>
                01.
              </span>
              <Calendar className="w-5 h-5" style={{ color: 'var(--muted)' }} aria-hidden="true" />
            </div>
            <h3 className="font-display text-lg font-bold">Pick any 24/7 window</h3>
            <p className="text-sm leading-relaxed" style={{ color: 'var(--muted)' }}>
              Monday to Sunday, dawn to midnight — choose any dates and any hours from 12 am to 12 am.
            </p>
          </div>

          <div className="surface-panel p-6 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold tabular-nums" style={{ color: 'var(--accent)' }}>
                02.
              </span>
              <Link2 className="w-5 h-5" style={{ color: 'var(--muted)' }} aria-hidden="true" />
            </div>
            <h3 className="font-display text-lg font-bold">Drop one link in WhatsApp</h3>
            <p className="text-sm leading-relaxed" style={{ color: 'var(--muted)' }}>
              Friends open the link directly in their browser, tap or drag when they are free, and hit save.
            </p>
          </div>

          <div className="surface-panel p-6 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold tabular-nums" style={{ color: 'var(--accent)' }}>
                03.
              </span>
              <Clock className="w-5 h-5" style={{ color: 'var(--muted)' }} aria-hidden="true" />
            </div>
            <h3 className="font-display text-lg font-bold">Everyone sees updates live</h3>
            <p className="text-sm leading-relaxed" style={{ color: 'var(--muted)' }}>
              Even if five friends tap at the exact same second, our database merges every reply and highlights the best shared window.
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}
