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
import type { CalendarStatus, InterviewRoundView } from '@resumegraph/core';
import { CalendarRefusedError, type CalendarClient } from '../../api.js';

/** What the owner has to be told about the connection. */
export type CalendarNotice =
  /** Access was not granted at Google. */
  | 'refused'
  /** The return address was old, already used, or another account's. */
  | 'expired'
  | 'connect_failed'
  | 'sync_failed';

interface GoogleCalendarState {
  /** Null until read, and while it cannot be: nothing about Google is shown. */
  status: CalendarStatus | null;
  syncing: boolean;
  notice: CalendarNotice | null;
  /** Leaves for Google's consent page. */
  connect: () => Promise<void>;
  /** Finishes connecting with what Google answered. */
  finish: (answer: URLSearchParams | null) => Promise<void>;
  sync: () => Promise<void>;
  /** Rejects when it did not happen. */
  disconnect: () => Promise<void>;
  accept: (id: string) => Promise<InterviewRoundView | null>;
  /** How many suggestions left with it. */
  dismiss: (id: string) => Promise<number>;
}

const nothing = async () => undefined;

const Context = createContext<GoogleCalendarState>({
  status: null,
  syncing: false,
  notice: null,
  connect: nothing,
  finish: nothing,
  sync: nothing,
  disconnect: nothing,
  accept: async () => null,
  dismiss: async () => 0,
});

/**
 * The Google calendar connection, read once for the whole shell when the app
 * opens and when it regains focus. A connection that has not synced for a
 * while is synced then.
 */
export function GoogleCalendarProvider({
  client,
  children,
}: {
  client: CalendarClient;
  children: ReactNode;
}) {
  const [status, setStatus] = useState<CalendarStatus | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [notice, setNotice] = useState<CalendarNotice | null>(null);
  /* Answers can arrive out of order: one older than what is shown is dropped. */
  const asked = useRef(0);
  const shown = useRef(0);
  const running = useRef(false);

  const read = useCallback(async (request: Promise<CalendarStatus>) => {
    const mine = ++asked.current;
    const next = await request;
    if (mine > shown.current) {
      shown.current = mine;
      setStatus(next);
    }
    return next;
  }, []);

  const sync = useCallback(async () => {
    if (running.current) return;
    running.current = true;
    setSyncing(true);
    setNotice(null);
    try {
      await read(client.sync());
    } catch {
      setNotice('sync_failed');
    } finally {
      running.current = false;
      setSyncing(false);
    }
  }, [client, read]);

  const refresh = useCallback(async () => {
    try {
      const next = await read(client.status());
      if (next.state === 'connected' && next.stale) await sync();
    } catch {
      /* The API recorded why. What was last read stays, and the next focus
         asks again. */
    }
  }, [client, read, sync]);

  useEffect(() => {
    const onFocus = () => void refresh();
    onFocus();
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, [refresh]);

  const connect = useCallback(async () => {
    setNotice(null);
    try {
      window.location.assign(await client.authorize());
    } catch {
      setNotice('connect_failed');
    }
  }, [client]);

  const finish = useCallback(
    async (answer: URLSearchParams | null) => {
      if (!answer) return;
      const code = answer.get('code');
      const state = answer.get('state');
      if (!code || !state) {
        setNotice(
          answer.get('error') === 'access_denied'
            ? 'refused'
            : 'connect_failed',
        );
        return;
      }
      try {
        await read(client.connect(code, state));
      } catch (error) {
        const reason =
          error instanceof CalendarRefusedError ? error.reason : undefined;
        setNotice(
          reason === 'access_not_granted'
            ? 'refused'
            : reason === 'invalid_state'
              ? 'expired'
              : 'connect_failed',
        );
        return;
      }
      void sync();
    },
    [client, read, sync],
  );

  const disconnect = useCallback(async () => {
    await client.disconnect();
    shown.current = ++asked.current;
    setNotice(null);
    setStatus({ state: 'disconnected' });
  }, [client]);

  /* The menu's number follows a decision at once, then the server's count. */
  const decided = useCallback(
    (count: number) => {
      setStatus((current) =>
        current && 'suggestions' in current
          ? {
              ...current,
              suggestions: Math.max(0, current.suggestions - count),
            }
          : current,
      );
      void refresh();
    },
    [refresh],
  );
  const accept = useCallback(
    async (id: string) => {
      const round = await client.accept(id);
      decided(1);
      return round;
    },
    [client, decided],
  );
  const dismiss = useCallback(
    async (id: string) => {
      const removed = await client.dismiss(id);
      decided(Math.max(1, removed));
      return removed;
    },
    [client, decided],
  );

  const value = useMemo(
    () => ({
      status,
      syncing,
      notice,
      connect,
      finish,
      sync,
      disconnect,
      accept,
      dismiss,
    }),
    [
      status,
      syncing,
      notice,
      connect,
      finish,
      sync,
      disconnect,
      accept,
      dismiss,
    ],
  );
  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export const useGoogleCalendar = () => useContext(Context);

/** The Calendar menu item's number: suggestions waiting for a decision. */
export function useSuggestionCount(): number {
  const { status } = useGoogleCalendar();
  return status && 'suggestions' in status ? status.suggestions : 0;
}
