import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';
import { ToastContext } from '@/hooks/useToast';
import { cn } from '@/utils/cn';

const AUTO_DISMISS_MS = 4500;

const VARIANT_STYLES = {
  success: 'border-[#BBF7D0] bg-white text-[var(--sp-text-primary)]',
  error: 'border-[#FECACA] bg-white text-[var(--sp-text-primary)]',
  info: 'border-[var(--sp-border)] bg-white text-[var(--sp-text-primary)]',
};

function ToastIcon({ variant }) {
  switch (variant) {
    case 'success':
      return (
        <CheckCircle2
          className="h-4 w-4 shrink-0 text-[var(--sp-status-published-dot)]"
          aria-hidden="true"
        />
      );
    case 'error':
      return (
        <AlertCircle
          className="h-4 w-4 shrink-0 text-[var(--sp-status-out-dot)]"
          aria-hidden="true"
        />
      );
    case 'info':
      return (
        <Info
          className="h-4 w-4 shrink-0 text-[var(--sp-accent)]"
          aria-hidden="true"
        />
      );
  }
}

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const timersRef = useRef(new Map());

  const dismissToast = useCallback((id) => {
    const timer = timersRef.current.get(id);
    if (timer !== undefined) {
      window.clearTimeout(timer);
      timersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const showToast = useCallback(
    ({ title, description, variant = 'info' }) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      setToasts((prev) => [...prev.slice(-3), { id, title, description, variant }]);
      const timer = window.setTimeout(() => {
        dismissToast(id);
      }, AUTO_DISMISS_MS);
      timersRef.current.set(id, timer);
    },
    [dismissToast],
  );

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      timers.forEach((timer) => window.clearTimeout(timer));
      timers.clear();
    };
  }, []);

  const value = useMemo(
    () => ({ showToast, dismissToast }),
    [showToast, dismissToast],
  );

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        aria-live="polite"
        aria-label="Notifications"
        className="pointer-events-none fixed right-4 bottom-4 left-4 z-50 flex flex-col gap-2 sm:left-auto sm:w-full sm:max-w-sm"
      >
        {toasts.map((toast) => (
          <div
            key={toast.id}
            role="status"
            className={cn(
              'pointer-events-auto flex items-start gap-3 rounded-[10px] border p-3.5 shadow-md',
              VARIANT_STYLES[toast.variant],
            )}
          >
            <div className="mt-0.5">
              <ToastIcon variant={toast.variant} />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[13px] font-medium text-[var(--sp-text-primary)]">
                {toast.title}
              </p>
              {toast.description ? (
                <p className="mt-0.5 text-[12px] text-[var(--sp-text-secondary)]">
                  {toast.description}
                </p>
              ) : null}
            </div>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label="Dismiss notification"
              className="rounded-[6px] p-1 text-[var(--sp-text-secondary)] hover:bg-[var(--sp-bg-hover)] hover:text-[var(--sp-text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--sp-accent)]"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}
