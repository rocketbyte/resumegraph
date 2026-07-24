import { useCallback, useState, type ReactNode } from 'react';

export interface ToastItem {
  id: string;
  message: ReactNode;
}

/** Minimal toast store: push transient messages, auto-dismissing after `ttl`. */
export function useToasts(ttl = 4000) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const dismiss = useCallback((id: string) => {
    setToasts((t) => t.filter((x) => x.id !== id));
  }, []);

  const push = useCallback(
    (message: ReactNode) => {
      const id = Math.random().toString(36).slice(2);
      setToasts((t) => [...t, { id, message }]);
      if (ttl > 0) setTimeout(() => dismiss(id), ttl);
      return id;
    },
    [ttl, dismiss],
  );

  return { toasts, push, dismiss };
}

export interface ToastRegionProps {
  toasts: ToastItem[];
}

/** Fixed, polite live region rendering transient toasts. */
export function ToastRegion({ toasts }: ToastRegionProps) {
  return (
    <div className="ui-toast-region" role="region" aria-live="polite">
      {toasts.map((t) => (
        <div key={t.id} className="ui-toast">
          {t.message}
        </div>
      ))}
    </div>
  );
}
