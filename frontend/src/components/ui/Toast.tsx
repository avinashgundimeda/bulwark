import React from 'react';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';

export interface ToastMessage {
  id: string;
  tone: 'success' | 'error' | 'info';
  title: string;
  detail?: string;
}

export const ToastContainer: React.FC<{
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}> = ({ toasts, onDismiss }) => {
  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed bottom-4 right-4 z-[60] flex flex-col gap-2 w-[340px] max-w-[calc(100vw-2rem)] no-print"
    >
      {toasts.map((toast) => {
        const icon =
          toast.tone === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-[var(--color-verified)] shrink-0 mt-0.5" />
          ) : toast.tone === 'error' ? (
            <AlertCircle className="w-4 h-4 text-[var(--color-blocker)] shrink-0 mt-0.5" />
          ) : (
            <Info className="w-4 h-4 text-[var(--color-brand)] shrink-0 mt-0.5" />
          );

        return (
          <div
            key={toast.id}
            className="flex items-start gap-2.5 p-3 bg-[var(--color-surface)] border border-[var(--color-border-strong)] rounded-[var(--radius-lg)] shadow-[var(--shadow-md)]"
          >
            {icon}
            <div className="flex-1 min-w-0">
              <p className="text-[13px] font-medium text-[var(--color-text-primary)]">{toast.title}</p>
              {toast.detail && (
                <p className="text-[12px] text-[var(--color-text-secondary)] mt-0.5">{toast.detail}</p>
              )}
            </div>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              aria-label="Dismiss notification"
              className="p-0.5 text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)] cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
