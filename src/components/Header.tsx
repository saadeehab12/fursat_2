import { navigate } from '../router';

type HeaderProps = {
  onNewPlan: () => void;
  onScrollHowItWorks: () => void;
};

export function Header({ onNewPlan, onScrollHowItWorks }: HeaderProps) {
  return (
    <header
      className="w-full border-b"
      style={{
        backgroundColor: 'var(--panel-bg)',
        borderColor: 'var(--row-border)',
      }}
    >
      <div className="truck-band" aria-hidden="true" />
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single clean wordmark */}
        <a
          href="#/"
          onClick={(e) => {
            e.preventDefault();
            navigate('/');
          }}
          className="font-display text-2xl font-extrabold tracking-tight whitespace-nowrap shrink-0 no-underline"
          style={{ color: 'var(--ink)' }}
        >
          Fursat
        </a>

        {/* Zone 2: Clean single-line navigation links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7 text-sm font-medium"
          style={{ color: 'var(--muted)' }}
        >
          <a
            href="#/"
            onClick={(e) => {
              e.preventDefault();
              navigate('/');
            }}
            className="hover:underline underline-offset-4 whitespace-nowrap shrink-0"
            style={{ color: 'var(--ink)' }}
          >
            Create Plan
          </a>
          <a
            href="#/demo"
            onClick={(e) => {
              e.preventDefault();
              navigate('/demo');
            }}
            className="hover:underline underline-offset-4 whitespace-nowrap shrink-0"
          >
            Quiz Demo
          </a>
          <a
            href="#/demo-247"
            onClick={(e) => {
              e.preventDefault();
              navigate('/demo-247');
            }}
            className="hover:underline underline-offset-4 whitespace-nowrap shrink-0"
          >
            24/7 Chai Demo
          </a>
          <a
            href="#how-it-works"
            onClick={(e) => {
              e.preventDefault();
              onScrollHowItWorks();
            }}
            className="hover:underline underline-offset-4 whitespace-nowrap shrink-0"
          >
            How It Works
          </a>
        </nav>

        {/* Zone 3: Single primary action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onNewPlan}
            className="btn-primary px-4 py-2 text-sm font-bold whitespace-nowrap shrink-0 cursor-pointer"
          >
            New Plan
          </button>
        </div>
      </div>
    </header>
  );
}
