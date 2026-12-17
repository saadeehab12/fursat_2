import { Check, AlertCircle, Info } from 'lucide-react';

export type ToastItem = {
  id: number;
  text: string;
  tone?: 'success' | 'error' | 'info';
};

export function Toast({ toast }: { toast: ToastItem | null }) {
  return (
    <div
      aria-live="polite"
      aria-atomic="true"
      className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 pointer-events-none px-4 w-full max-w-md flex justify-center"
    >
      {toast && (
        <div
          role="status"
          className="pointer-events-auto flex items-center gap-2.5 px-4 py-3 text-sm font-semibold shadow-lg transition-opacity duration-150"
          style={{
            backgroundColor:
              toast.tone === 'error' ? '#991B1B' : 'var(--ink)',
            color: '#FFFFFF',
            borderRadius: '12px',
            border: '1px solid rgba(255,255,255,0.16)',
          }}
        >
          {toast.tone === 'error' ? (
            <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
          ) : toast.tone === 'info' ? (
            <Info className="w-4 h-4 shrink-0" aria-hidden="true" />
          ) : (
            <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
          )}
          <span>{toast.text}</span>
        </div>
      )}
    </div>
  );
}
