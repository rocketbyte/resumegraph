import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { UpNext, UpNextItem } from '@resumegraph/core';
import type { ApplicationClient } from '../../api.js';
import { useActiveZone } from '../../i18n/index.js';

const REFRESH_MS = 5 * 60_000;

interface UpNextState {
  client: ApplicationClient | null;
  /** Null until the first read lands; `failed` when it could not be read. */
  data: UpNext | null;
  failed: boolean;
  refresh: () => void;
}

const Context = createContext<UpNextState>({
  client: null,
  data: null,
  failed: false,
  refresh: () => undefined,
});

/**
 * What is overdue, due today and this week, read once for the shell and
 * refreshed when the app regains focus and every five minutes while visible —
 * not on every navigation (#127).
 */
export function UpNextProvider({
  client,
  children,
}: {
  client: ApplicationClient;
  children: ReactNode;
}) {
  const zone = useActiveZone();
  const [data, setData] = useState<UpNext | null>(null);
  const [failed, setFailed] = useState(false);
  const [generation, setGeneration] = useState(0);
  const refresh = useCallback(() => setGeneration((g) => g + 1), []);

  useEffect(() => {
    let alive = true;
    client
      .upNext(zone)
      .then((next) => {
        if (!alive) return;
        setData(next);
        setFailed(false);
      })
      .catch(() => alive && setFailed(true));
    return () => {
      alive = false;
    };
  }, [client, zone, generation]);

  useEffect(() => {
    const onFocus = () => refresh();
    window.addEventListener('focus', onFocus);
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') refresh();
    }, REFRESH_MS);
    return () => {
      window.removeEventListener('focus', onFocus);
      window.clearInterval(timer);
    };
  }, [refresh]);

  const value = useMemo(
    () => ({ client, data, failed, refresh }),
    [client, data, failed, refresh],
  );
  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export const useUpNext = () => useContext(Context);

export const itemApplication = (item: UpNextItem): string | undefined =>
  item.type === 'round'
    ? item.application_id
    : item.type === 'reminder'
      ? item.reminder.application_id
      : item.suggestion.application_id;

/** Applications with something overdue or due today, for the card marker. */
export function useDueApplications(): ReadonlySet<string> {
  const { data } = useUpNext();
  return useMemo(
    () =>
      new Set(
        [...(data?.overdue ?? []), ...(data?.today ?? [])].flatMap((item) => {
          const id = itemApplication(item);
          return id ? [id] : [];
        }),
      ),
    [data],
  );
}

/** The sidebar's number: overdue plus today. */
export function useAttentionCount(): number {
  const { data } = useUpNext();
  return data ? data.counts.overdue + data.counts.today : 0;
}
