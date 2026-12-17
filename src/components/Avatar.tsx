export function Avatar({ name, index }: { name: string; index: number }) {
  const initial = (name.trim()[0] || '?').toUpperCase();
  const varName = `var(--av-${(index % 5) + 1})`;
  return (
    <span
      aria-hidden="true"
      className="inline-flex items-center justify-center w-8 h-8 rounded-full text-xs font-bold shrink-0 select-none"
      style={{
        backgroundColor: varName,
        color: 'var(--av-ink)',
        border: 'var(--av-border)',
      }}
    >
      {initial}
    </span>
  );
}
