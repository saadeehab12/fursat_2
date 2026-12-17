import { THEMES } from '../themes';
import type { ThemeId } from '../types';

type ThemeToolbarProps = {
  theme: ThemeId;
  onChangeTheme: (t: ThemeId) => void;
  urduTagline: string;
  englishHint: string;
};

export function ThemeToolbar({
  theme,
  onChangeTheme,
  urduTagline,
  englishHint,
}: ThemeToolbarProps) {
  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-5 pb-2">
      <div
        className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b"
        style={{ borderColor: 'rgba(120, 100, 80, 0.18)' }}
      >
        {/* Engaging Urdu tagline + English hint */}
        <div className="min-w-0">
          <p
            className="font-urdu text-lg sm:text-xl font-bold"
            lang="ur"
            dir="rtl"
            style={{ color: 'var(--accent)', textAlign: 'left' }}
          >
            {urduTagline}
          </p>
          <p className="text-xs sm:text-sm" style={{ color: 'var(--muted)' }}>
            {englishHint}
          </p>
        </div>

        {/* Interactive 2-theme switcher: Chai | Truck Art */}
        <div
          role="group"
          aria-label="Choose website theme"
          className="inline-flex items-center p-1 gap-1 self-start sm:self-auto shrink-0"
          style={{
            backgroundColor: 'var(--bg-subtle)',
            border: 'var(--row-border)',
            borderRadius: '12px',
          }}
        >
          {(['chai', 'truck'] as ThemeId[]).map((id) => {
            const active = theme === id;
            const cfg = THEMES[id];
            return (
              <button
                key={id}
                type="button"
                aria-pressed={active}
                onClick={() => onChangeTheme(id)}
                className="px-3.5 py-2 text-xs sm:text-sm font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                style={{
                  borderRadius: '9px',
                  backgroundColor: active ? 'var(--accent)' : 'transparent',
                  color: active ? 'var(--accent-ink)' : 'var(--ink)',
                }}
              >
                {cfg.label} · <span lang="ur">{cfg.urduLabel}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
