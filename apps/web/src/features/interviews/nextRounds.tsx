import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import { IconCalendarEvent } from '@tabler/icons-react';
import type { ApplicationClient } from '../../api.js';
import { formatDate, m } from '../../i18n/index.js';
import { viewerZone } from './rounds.js';

type Next = ReadonlyMap<string, string>;

const Context = createContext<Next>(new Map());

/** The window read for chips: the schedule's widest, starting now. */
const WINDOW_DAYS = 62;

/** Each application's soonest scheduled round, from one schedule read. */
export function useNextRounds(client: ApplicationClient, enabled: boolean) {
  const [next, setNext] = useState<Next>(new Map());
  const [generation, setGeneration] = useState(0);
  const refresh = useCallback(() => setGeneration((g) => g + 1), []);

  useEffect(() => {
    if (!enabled) return;
    let alive = true;
    const from = new Date();
    const to = new Date(from.getTime() + WINDOW_DAYS * 86_400_000);
    client
      .schedule(from.toISOString(), to.toISOString())
      .then((items) => {
        if (!alive) return;
        const soonest = new Map<string, string>();
        for (const item of items) {
          if (item.type !== 'interview' || item.status !== 'scheduled')
            continue;
          const held = soonest.get(item.application_id);
          if (!held || item.starts_at < held)
            soonest.set(item.application_id, item.starts_at);
        }
        setNext(soonest);
      })
      /* The chip is a convenience; the board stands without it. */
      .catch(() => alive && setNext(new Map()));
    return () => {
      alive = false;
    };
  }, [client, enabled, generation]);

  return { next, refresh };
}

export function NextRoundsProvider({
  value,
  children,
}: {
  value: Next;
  children: ReactNode;
}) {
  return <Context.Provider value={value}>{children}</Context.Provider>;
}

/** "Tue 10:00": the day and local time of the application's next round. */
export function NextRoundChip({ applicationId }: { applicationId: string }) {
  const at = useContext(Context).get(applicationId);
  if (!at) return null;
  const label = formatDate(at, {
    weekday: 'short',
    hour: 'numeric',
    minute: '2-digit',
    timeZone: viewerZone(),
  });
  return (
    <span
      className="inline-flex items-center gap-1 rounded-md whitespace-nowrap bg-primary/10 px-1.5 py-0.5 text-xs font-medium text-primary"
      title={m.round_next({ when: label })}
    >
      <IconCalendarEvent className="size-3.5" aria-hidden="true" />
      <span className="sr-only">{m.round_next({ when: label })}</span>
      <span aria-hidden="true">{label}</span>
    </span>
  );
}
