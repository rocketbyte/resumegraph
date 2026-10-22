import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import { IconCalendarEvent, IconVideo } from '@tabler/icons-react';
import type { ApplicationClient } from '../../api.js';
import { formatDate, m } from '../../i18n/index.js';
import { RoundPopover, type ScheduledRound } from './RoundPopover.js';
import { viewerZone } from './rounds.js';

/** Each application's soonest scheduled round. */
type Next = ReadonlyMap<string, ScheduledRound>;

const Context = createContext<Next>(new Map());

/** The window read for chips: the schedule's widest, starting now. */
const WINDOW_DAYS = 62;
const DAY = 86_400_000;

/** Each application's soonest scheduled round, from one schedule read. */
export function useNextRounds(client: ApplicationClient, enabled: boolean) {
  const [next, setNext] = useState<Next>(new Map());
  /* Rounds scheduled in the coming seven days, for the page's lede. */
  const [thisWeek, setThisWeek] = useState(0);
  const [generation, setGeneration] = useState(0);
  const refresh = useCallback(() => setGeneration((g) => g + 1), []);

  useEffect(() => {
    if (!enabled) return;
    let alive = true;
    const from = new Date();
    const to = new Date(from.getTime() + WINDOW_DAYS * DAY);
    const weekEnd = new Date(from.getTime() + 7 * DAY).toISOString();
    client
      .schedule(from.toISOString(), to.toISOString())
      .then((items) => {
        if (!alive) return;
        const soonest = new Map<string, ScheduledRound>();
        let week = 0;
        for (const item of items) {
          if (item.type !== 'interview' || item.status !== 'scheduled')
            continue;
          if (item.starts_at < weekEnd) week += 1;
          const held = soonest.get(item.application_id);
          if (!held || item.starts_at < held.starts_at)
            soonest.set(item.application_id, item);
        }
        setNext(soonest);
        setThisWeek(week);
      })
      /* The chip is a convenience; the board stands without it. */
      .catch(() => {
        if (!alive) return;
        setNext(new Map());
        setThisWeek(0);
      });
    return () => {
      alive = false;
    };
  }, [client, enabled, generation]);

  return { next, thisWeek, refresh };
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
  const round = useContext(Context).get(applicationId);
  if (!round) return null;
  const label = formatDate(round.starts_at, {
    weekday: 'short',
    hour: 'numeric',
    minute: '2-digit',
    timeZone: viewerZone(),
  });
  return (
    <RoundPopover
      round={round}
      render={
        <button
          type="button"
          /* Inside a row that opens the application: this opens the round. */
          onClick={(e) => e.stopPropagation()}
          onKeyDown={(e) => e.stopPropagation()}
          className="inline-flex cursor-pointer items-center gap-1 rounded-md whitespace-nowrap bg-primary/10 px-1.5 py-0.5 text-xs font-medium text-primary hover:bg-primary/15"
          aria-label={m.round_next({ when: label })}
        />
      }
    >
      {round.meeting_url ? (
        <IconVideo className="size-3.5" aria-hidden="true" />
      ) : (
        <IconCalendarEvent className="size-3.5" aria-hidden="true" />
      )}
      <span aria-hidden="true">{label}</span>
    </RoundPopover>
  );
}

/** The calendar day of an instant in the viewer's zone, as YYYY-MM-DD. */
const dayIn = (at: Date, timeZone: string) =>
  new Intl.DateTimeFormat('en-CA', { timeZone }).format(at);

/** "Tomorrow, 7:00 PM": today and tomorrow by name, a later day by weekday. */
export function soonLabel(at: string, now = new Date()): string {
  const timeZone = viewerZone();
  const ahead = Math.round(
    (Date.parse(dayIn(new Date(at), timeZone)) -
      Date.parse(dayIn(now, timeZone))) /
      DAY,
  );
  const day =
    ahead === 0
      ? m.cal_today()
      : ahead === 1
        ? m.cal_tomorrow()
        : formatDate(at, {
            weekday: 'short',
            month: 'short',
            day: 'numeric',
            timeZone,
          });
  const time = formatDate(at, { hour: 'numeric', minute: '2-digit', timeZone });
  return `${day}, ${time}`;
}

/** A card's "Next round" row: when the application's soonest round is. */
export function NextRoundStrip({ applicationId }: { applicationId: string }) {
  const round = useContext(Context).get(applicationId);
  if (!round) return null;
  const when = soonLabel(round.starts_at);
  return (
    <RoundPopover
      round={round}
      render={
        <button
          type="button"
          aria-label={`${m.round_next_label()}: ${when}`}
          className="flex w-full cursor-pointer flex-wrap items-center gap-x-2 gap-y-0.5 rounded-(--radius-sm) bg-(--color-surface-2) px-2.5 py-2 text-start text-xs font-medium transition-colors hover:bg-(--color-surface-3)"
        />
      }
    >
      <span className="inline-flex flex-1 items-center gap-2 whitespace-nowrap">
        {/* A camera when there is a meeting to join from here. */}
        {round.meeting_url ? (
          <IconVideo
            className="size-3.5 shrink-0 text-(--color-warning-ink)"
            aria-hidden="true"
          />
        ) : (
          <IconCalendarEvent
            className="size-3.5 shrink-0 text-(--color-warning-ink)"
            aria-hidden="true"
          />
        )}
        {m.round_next_label()}
      </span>
      <span className="font-semibold whitespace-nowrap text-(--color-warning-ink)">
        {when}
      </span>
    </RoundPopover>
  );
}
