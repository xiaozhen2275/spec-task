import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';

export type ToastKind = 'success' | 'error' | 'info';

export interface ToastItem {
  id: string;
  kind: ToastKind;
  message: string;
}

interface ToastContextValue {
  showToast: (message: string, kind?: ToastKind) => void;
  toasts: ToastItem[];
  dismiss: (id: string) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

const AUTO_DISMISS_MS: Record<ToastKind, number> = {
  success: 3_000,
  error: 5_000,
  info: 3_000,
};

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const timers = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
    const timer = timers.current.get(id);
    if (timer) {
      clearTimeout(timer);
      timers.current.delete(id);
    }
  }, []);

  const showToast = useCallback(
    (message: string, kind: ToastKind = 'info') => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      setToasts((prev) => [...prev, { id, kind, message }]);
      const timer = setTimeout(() => dismiss(id), AUTO_DISMISS_MS[kind]);
      timers.current.set(id, timer);
    },
    [dismiss],
  );

  useEffect(() => {
    const timersSnapshot = timers.current;
    return () => {
      timersSnapshot.forEach((t) => clearTimeout(t));
      timersSnapshot.clear();
    };
  }, []);

  const value = useMemo(() => ({ showToast, toasts, dismiss }), [showToast, toasts, dismiss]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <ToastRegion />
    </ToastContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within ToastProvider');
  return ctx;
}

function ToastRegion() {
  const { toasts, dismiss } = useToast();
  const palette: Record<ToastKind, string> = {
    success: 'bg-success text-white',
    error: 'bg-danger text-white',
    info: 'bg-gray-800 text-white',
  };
  return (
    <div
      data-testid="toast-region"
      role="region"
      aria-live="polite"
      aria-label="通知"
      className="pointer-events-none fixed bottom-4 right-4 z-50 flex flex-col gap-2"
    >
      {toasts.map((t) => (
        <div
          key={t.id}
          data-testid="toast"
          data-type={t.kind}
          role={t.kind === 'error' ? 'alert' : 'status'}
          className={`pointer-events-auto min-w-[200px] max-w-sm rounded-md px-4 py-2 shadow-md ${palette[t.kind]}`}
        >
          <div className="flex items-center justify-between gap-3">
            <span>{t.message}</span>
            <button
              type="button"
              onClick={() => dismiss(t.id)}
              aria-label="关闭通知"
              className="rounded p-0.5 hover:bg-white/20"
            >
              ×
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
