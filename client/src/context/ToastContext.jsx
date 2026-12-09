import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import { AlertCircle, AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';
import { cn } from '../lib/utils';

const ToastContext = createContext(null);

const VARIANTS = {
  success: {
    icon: CheckCircle2,
    iconClass: 'bg-emerald-50 text-emerald-600',
    bar: 'bg-emerald-500',
  },
  error: {
    icon: AlertCircle,
    iconClass: 'bg-rose-50 text-rose-600',
    bar: 'bg-rose-500',
  },
  warning: {
    icon: AlertTriangle,
    iconClass: 'bg-amber-50 text-amber-600',
    bar: 'bg-amber-500',
  },
  info: {
    icon: Info,
    iconClass: 'bg-brand-50 text-brand-600',
    bar: 'bg-brand-500',
  },
};

let counter = 0;

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const timers = useRef(new Map());

  const dismiss = useCallback((id) => {
    setToasts((current) => current.filter((toast) => toast.id !== id));
    const timer = timers.current.get(id);
    if (timer) {
      window.clearTimeout(timer);
      timers.current.delete(id);
    }
  }, []);

  const addToast = useCallback(
    ({ type = 'info', title, message = '', duration = 5000 }) => {
      counter += 1;
      const id = `toast-${counter}`;
      setToasts((current) => [...current.slice(-3), { id, type, title, message }]);
      if (duration > 0) {
        const timer = window.setTimeout(() => dismiss(id), duration);
        timers.current.set(id, timer);
      }
      return id;
    },
    [dismiss],
  );

  const toast = useMemo(
    () => ({
      addToast,
      dismiss,
      success: (title, message, duration) => addToast({ type: 'success', title, message, duration }),
      error: (title, message, duration) => addToast({ type: 'error', title, message, duration }),
      warning: (title, message, duration) => addToast({ type: 'warning', title, message, duration }),
      info: (title, message, duration) => addToast({ type: 'info', title, message, duration }),
    }),
    [addToast, dismiss],
  );

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <div
        aria-live="polite"
        aria-atomic="false"
        className="pointer-events-none fixed inset-x-0 bottom-0 z-[100] flex flex-col items-center gap-2 p-4 sm:inset-x-auto sm:right-0 sm:bottom-0 sm:items-end sm:p-6"
      >
        {toasts.map((item) => {
          const variant = VARIANTS[item.type] || VARIANTS.info;
          const Icon = variant.icon;
          return (
            <div
              key={item.id}
              role="status"
              className="pointer-events-auto relative w-full max-w-sm animate-slide-in-right overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-4 pr-10 shadow-lift"
            >
              <span className={cn('absolute inset-y-0 left-0 w-1', variant.bar)} aria-hidden="true" />
              <div className="flex gap-3">
                <span className={cn('mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full', variant.iconClass)}>
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-900">{item.title}</p>
                  {item.message ? <p className="mt-0.5 text-[13px] leading-relaxed text-slate-500">{item.message}</p> : null}
                </div>
              </div>
              <button
                type="button"
                onClick={() => dismiss(item.id)}
                className="absolute top-3 right-3 rounded-lg p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
                aria-label="Dismiss notification"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) throw new Error('useToast must be used inside ToastProvider');
  return context;
}
