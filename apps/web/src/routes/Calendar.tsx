import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
} from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import {
  IconBell,
  IconBriefcase,
  IconCheck,
  IconChevronLeft,
  IconChevronRight,
  IconClipboardText,
  IconCode,
  IconFileText,
  IconFlag,
  IconPencil,
  IconPhone,
  IconPlus,
  IconUsers,
  IconVideo,
  type Icon as TablerIcon,
} from '@tabler/icons-react';
import type {
  ApplicationSummary,
  InterviewKind,
  InterviewRoundView,
  NewInterviewRound,
  ScheduleItem,
  UpdateProfileRequest,
  UserProfile,
} from '@resumegraph/core';
import { zonedDateTime, zonedWallTimeToInstant } from '@resumegraph/core';
import { GoogleCalendarBar } from '../features/google-calendar/GoogleCalendarBar.js';
import { useGoogleCalendar } from '../features/google-calendar/googleCalendar.js';
import {
  SuggestionActions,
  SuggestionChip,
  type SuggestionDecisions,
} from '../features/google-calendar/Suggestion.js';
import { Button, buttonVariants } from '@/components/ui/button';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { Skeleton } from '@/components/ui/skeleton';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { useIsMobile } from '@/hooks/use-mobile';
import { cn } from '@/lib/utils';
import { createApplicationClient, type ApplicationClient } from '../api.js';
import { useDocumentLinks } from '../features/applications/documentLinks.js';
import { ScheduleRoundSheet } from '../features/interviews/ScheduleRoundSheet.js';
import { soonLabel } from '../features/interviews/nextRounds.js';
import { RoundPopover } from '../features/interviews/RoundPopover.js';
import {
  addDays,
  dayKey,
  days,
  kindLabel,
  monthGrid,
  parseDay,
  patchFrom,
  roundName,
  saveEdit,
  startOfWeek,
  timeOf,
} from '../features/interviews/rounds.js';
import { useUpNext } from '../features/reminders/upNext.js';
import { ZoneOffer } from '../features/time-zone/ZoneOffer.js';
import {
  activeZone,
  formatDate,
  formatDateRange,
  formatDay,
  m,
  todayKey as zoneToday,
  useActiveZone,
} from '../i18n/index.js';
import { PAGE, PAGE_HEAD, PAGE_LEDE, PAGE_TITLE } from '@/components/page';
import { useSettled } from '../hooks/useSettled.js';
import { LoadingState } from '@/components/LoadingState';

export interface CalendarProps {
  /** Injectable for tests; defaults to the shell's client. */
  client?: ApplicationClient;
  /** The account, for the offer to use this device's zone. */
  profile?: UserProfile | null;
  onSaveProfile?: (input: UpdateProfileRequest) => Promise<UserProfile>;
}

type View = 'month' | 'week' | 'day' | 'agenda';
const VIEWS: readonly View[] = ['month', 'week', 'day', 'agenda'];
const AGENDA_DAYS = 30;
/** The time grid's hours: 7 AM to 9 PM, one row an hour. */
const FIRST_HOUR = 7;
const LAST_HOUR = 21;
const HOUR_PX = 52;
/** An event never draws shorter than this, so its two lines fit. */
const MIN_EVENT_PX = 46;
/** What "Up next" reads: the rest of this week and the two after it. */
const UPCOMING_DAYS = 14;

const KIND_ICONS: Record<InterviewKind, TablerIcon> = {
  recruiter_call: IconPhone,
  phone_screen: IconPhone,
  technical: IconCode,
  behavioral: IconUsers,
  case_study: IconClipboardText,
  take_home: IconClipboardText,
  panel: IconUsers,
  onsite: IconBriefcase,
  final: IconBriefcase,
  other: IconBriefcase,
};

type Interview = Extract<ScheduleItem, { type: 'interview' }>;

type Reminder = Extract<ScheduleItem, { type: 'reminder' }>;

/** What an item's own actions do on this page. */
interface ItemActions extends SuggestionDecisions {
  /** Opens a round with no application, which has no page of its own. */
  open: (round: Interview) => void;
  remove: (round: Interview) => void;
}

/** How an item draws: a line in a month cell, a row in the agenda, a block on the time grid. */
type Face = 'chip' | 'row' | 'block';

/** The day an instant falls on in a zone. */
const dayOfInstant = (iso: string, zone: string) =>
  zonedDateTime(new Date(iso), zone).date;

/** When a carried day starts in a zone, as the API is asked. */
const startOfZoneDay = (day: Date, zone: string) =>
  zonedWallTimeToInstant(dayKey(day), '00:00', zone).instant;

/** Minutes past midnight as the account's clock reads an instant. */
const wallMinutes = (at: Date) => {
  const [hour, minute] = zonedDateTime(at, activeZone())
    .time.split(':')
    .map(Number) as [number, number];
  return hour * 60 + minute;
};

const itemDay = (item: ScheduleItem, zone: string) =>
  item.type === 'deadline'
    ? item.date
    : item.type === 'reminder'
      ? 'date' in item.due
        ? item.due.date
        : dayOfInstant(item.due.at, zone)
      : dayOfInstant(item.starts_at, zone);

/** All-day items first, then by time. */
const itemTime = (item: ScheduleItem) =>
  item.type === 'deadline'
    ? ''
    : item.type === 'reminder'
      ? 'date' in item.due
        ? ''
        : item.due.at
      : item.starts_at;

const itemKey = (item: ScheduleItem) =>
  item.type === 'deadline'
    ? `d-${item.application_id}`
    : `${item.type}-${item.id}`;

/** A round that has happened: completed, or over by the clock. */
const isPast = (item: Interview, now: Date) =>
  item.status === 'completed' ||
  Date.parse(item.ends_at ?? item.starts_at) < now.getTime();

/**
 * The colour an item takes. The next round is the one filled solid — the thing
 * to prepare for — later ones are tinted, and what is over or called off greys.
 */
function toneOf(item: ScheduleItem, nextId: string | undefined, now: Date) {
  if (item.type === 'deadline')
    return 'border border-dashed border-(--color-warning-ink) bg-(--color-surface) text-(--color-text)';
  /* Faded behind its text, never the text itself, and outlined as unsettled. */
  if (item.type === 'suggestion')
    return 'border border-dashed border-(--color-border-strong) bg-[color-mix(in_oklab,var(--color-surface-2)_60%,transparent)] text-(--color-text-muted)';
  if (item.type === 'reminder')
    return item.status === 'done'
      ? 'bg-(--color-surface-2) text-(--color-text-muted) line-through'
      : 'bg-(--color-surface-2) text-(--color-text)';
  if (item.status === 'cancelled')
    return 'bg-(--color-surface-2) text-(--color-text-muted) line-through';
  if (isPast(item, now))
    return 'bg-(--color-surface-2) text-(--color-text-muted)';
  if (item.id === nextId)
    return 'bg-primary text-primary-foreground shadow-[0_2px_0_0_var(--color-accent-hover)]';
  return 'bg-(--color-accent-weak) text-(--color-accent-ink)';
}

/** A row in the agenda carries no fill: only what is over or called off greys. */
function rowToneOf(item: ScheduleItem, now: Date) {
  if (item.type === 'deadline') return '';
  if (item.type === 'suggestion') return 'text-(--color-text-muted)';
  if (item.type === 'reminder')
    return item.status === 'done'
      ? 'text-(--color-text-muted) line-through'
      : '';
  if (item.status === 'cancelled')
    return 'text-(--color-text-muted) line-through';
  return isPast(item, now) ? 'text-(--color-text-muted)' : '';
}

/** "Thu 22 · 7:00 PM": a round's day and time, as the side panel lists them. */
const shortWhen = (at: string) =>
  `${formatDate(at, { weekday: 'short' })} ${formatDate(at, { day: 'numeric' })} · ${formatDate(at, { hour: 'numeric', minute: '2-digit' })}`;

const isSuggested = (item: ScheduleItem) => item.type === 'suggestion';

/** The days a view shows, and the range read for them. */
function rangeOf(view: View, anchor: Date): Date[] {
  if (view === 'month') return monthGrid(anchor);
  if (view === 'week') {
    const start = startOfWeek(anchor);
    return days(start, addDays(start, 6));
  }
  if (view === 'day') return [anchor];
  return days(anchor, addDays(anchor, AGENDA_DAYS - 1));
}

/** Whose round it is: the company, or the event's own name without one. */
const ownerOf = (round: Interview) => round.company ?? roundName(round);

/** The first letter of that, for the tiles beside a round. */
const initialOf = (round: Interview) =>
  (Array.from(ownerOf(round).trim())[0] ?? '').toLocaleUpperCase();

/**
 * This week's rounds and the coming ones, for the lede and "Up next" — read
 * apart from the view, so paging through months does not change them.
 */
function useUpcoming(
  client: ApplicationClient,
  /** Reads again when it changes. */
  generation: string,
  zone: string,
) {
  const [rounds, setRounds] = useState<Interview[]>([]);
  useEffect(() => {
    let alive = true;
    const today = parseDay(zoneToday());
    const from = startOfZoneDay(startOfWeek(today), zone);
    const to = startOfZoneDay(addDays(today, UPCOMING_DAYS + 1), zone);
    client
      .schedule(from.toISOString(), to.toISOString())
      .then(
        (items) =>
          alive &&
          setRounds(
            items
              .filter((i): i is Interview => i.type === 'interview')
              .filter((i) => i.status !== 'cancelled')
              .sort((a, b) => a.starts_at.localeCompare(b.starts_at)),
          ),
      )
      /* A convenience beside the calendar; the calendar stands without it. */
      .catch(() => alive && setRounds([]));
    return () => {
      alive = false;
    };
  }, [client, generation, zone]);

  return useMemo(() => {
    const now = new Date();
    const monday = startOfWeek(parseDay(zoneToday(now)));
    const weekStart = startOfZoneDay(monday, zone);
    const weekEnd = startOfZoneDay(addDays(monday, 7), zone);
    const inWeek = rounds.filter((r) => {
      const at = Date.parse(r.starts_at);
      return at >= weekStart.getTime() && at < weekEnd.getTime();
    });
    const upcoming = rounds.filter(
      (r) =>
        r.status === 'scheduled' && Date.parse(r.starts_at) >= now.getTime(),
    );
    const earlier = inWeek.filter((r) => isPast(r, now)).at(-1);
    return { thisWeek: inWeek.length, upcoming, earlier };
  }, [rounds, zone]);
}

/**
 * Calendar: every round, deadline and reminder across active applications, as
 * a month, a week, a day or an agenda — held in the address — with the rounds
 * coming up beside it. No calendar library: four views over one list of days.
 */
export function Calendar({
  client: injected,
  profile = null,
  onSaveProfile,
}: CalendarProps) {
  const zone = useActiveZone();
  const links = useDocumentLinks();
  const [client] = useState(
    () => injected ?? links.client ?? createApplicationClient(),
  );
  const [params, setParams] = useSearchParams();
  const narrow = useIsMobile();
  const wide =
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(min-width: 1100px)').matches;

  const view: View = (VIEWS as string[]).includes(params.get('view') ?? '')
    ? (params.get('view') as View)
    : narrow
      ? 'agenda'
      : wide
        ? 'week'
        : 'month';
  const todayKey = zoneToday();
  const dateParam = params.get('date');
  const anchorKey =
    dateParam && /^\d{4}-\d{2}-\d{2}$/.test(dateParam) ? dateParam : todayKey;
  const anchor = useMemo(() => parseDay(anchorKey), [anchorKey]);

  const set = useCallback(
    (values: Record<string, string | null>) =>
      setParams(
        (current) => {
          const next = new URLSearchParams(current);
          for (const [k, v] of Object.entries(values)) {
            if (v === null) next.delete(k);
            else next.set(k, v);
          }
          return next;
        },
        { replace: true },
      ),
    [setParams],
  );

  const shown = useMemo(() => rangeOf(view, anchor), [view, anchor]);
  const first = shown[0] as Date;
  const last = shown.at(-1) as Date;
  /*
   * Two days wider than what is shown: a date-only reminder is filed at
   * midnight in the zone it was saved in, which may not be this one. Items
   * are placed by their own day, so the extra ones are not drawn.
   */
  const from = startOfZoneDay(addDays(first, -2), zone).toISOString();
  const to = startOfZoneDay(addDays(last, 3), zone).toISOString();

  const [items, setItems] = useState<ScheduleItem[] | null>(null);
  const [failed, setFailed] = useState(false);
  const settled = useSettled(items !== null || failed);
  const [generation, setGeneration] = useState(0);
  const reload = useCallback(() => setGeneration((g) => g + 1), []);
  /* A finished sync, or leaving Google, changes what the schedule holds. */
  const google = useGoogleCalendar();
  const inStep =
    google.status && 'last_synced_at' in google.status
      ? google.status.last_synced_at
      : google.status?.state;
  useEffect(() => {
    let alive = true;
    setFailed(false);
    client
      .schedule(from, to)
      .then((next) => alive && setItems(next))
      .catch(() => alive && setFailed(true));
    return () => {
      alive = false;
    };
  }, [client, from, to, generation, inStep]);

  const byDay = useMemo(() => {
    const map = new Map<string, ScheduleItem[]>();
    for (const item of items ?? []) {
      const key = itemDay(item, zone);
      map.set(key, [...(map.get(key) ?? []), item]);
    }
    for (const list of map.values()) {
      list.sort((a, b) => itemTime(a).localeCompare(itemTime(b)));
    }
    return map;
  }, [items, zone]);

  const { thisWeek, upcoming, earlier } = useUpcoming(
    client,
    `${generation} ${inStep}`,
    zone,
  );
  const next = upcoming[0];

  /* Scheduling: the applications are read when the sheet first opens. */
  const [scheduling, setScheduling] = useState<{
    date: string;
    time: string;
  } | null>(null);
  /* An event with no application, just added from Google or opened later. */
  const [editing, setEditing] = useState<InterviewRoundView | null>(null);
  const [applications, setApplications] = useState<ApplicationSummary[]>([]);
  const choosing = scheduling !== null || editing !== null;
  useEffect(() => {
    if (!choosing || applications.length > 0) return;
    client
      .list({ limit: 200 })
      .then((page) => setApplications(page.items))
      .catch(() => toast.error(m.track_load_failed()));
  }, [client, choosing, applications.length]);
  const targets = applications.map((a) => ({
    id: a.id,
    title: a.title,
    company: a.company,
  }));

  const actions: ItemActions = {
    open: (round) =>
      void client
        .getRound(round.id)
        .then(setEditing)
        .catch(() => toast.error(m.track_load_failed())),
    remove: (round) =>
      void client
        .removeRound(round.id)
        .then(reload)
        .catch(() => toast.error(m.track_action_failed())),
    /* Saved first: closing the panel keeps the event. */
    add: async (suggestion) => {
      try {
        const round = await google.accept(suggestion.id);
        if (round) setEditing(round);
        else toast(m.gcal_gone());
        reload();
      } catch {
        toast.error(m.track_action_failed());
      }
    },
    dismiss: async (suggestion) => {
      try {
        await google.dismiss(suggestion.id);
        toast(
          suggestion.repeats ? m.gcal_dismissed_series() : m.gcal_dismissed(),
        );
        reload();
      } catch {
        toast.error(m.track_action_failed());
      }
    },
  };

  const step = (direction: 1 | -1) => {
    const stepped =
      view === 'month'
        ? new Date(anchor.getFullYear(), anchor.getMonth() + direction, 1)
        : addDays(
            anchor,
            direction *
              (view === 'week' ? 7 : view === 'day' ? 1 : AGENDA_DAYS),
          );
    set({ date: dayKey(stepped) });
  };

  const title =
    view === 'month'
      ? formatDay(anchorKey, { month: 'long', year: 'numeric' })
      : view === 'day'
        ? formatDay(anchorKey, {
            weekday: 'long',
            month: 'long',
            day: 'numeric',
            year: 'numeric',
          })
        : formatDateRange(first, last);

  const openDay = (key: string) => set({ view: 'day', date: key });

  if (!settled) return <LoadingState />;

  return (
    <div data-slot="page" className={PAGE}>
      <header className={PAGE_HEAD}>
        <div>
          <h1 className={PAGE_TITLE}>{m.nav_calendar()}</h1>
          <p className={PAGE_LEDE}>
            {thisWeek > 0
              ? m.cal_lede_rounds({ count: thisWeek })
              : m.cal_lede_none()}
            {next &&
              ` · ${m.cal_lede_next({ when: soonLabel(next.starts_at) })}`}
          </p>
        </div>
        <Button
          size="lg"
          onClick={() => setScheduling({ date: todayKey, time: '' })}
        >
          <IconPlus />
          {m.round_schedule()}
        </Button>
      </header>

      {onSaveProfile && profile && !profile.time_zone && (
        <ZoneOffer profile={profile} onSaveProfile={onSaveProfile} />
      )}

      <GoogleCalendarBar />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => set({ date: null })}
          >
            {m.cal_today()}
          </Button>
          <div className="flex gap-0.5">
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={m.cal_previous()}
              onClick={() => step(-1)}
            >
              <IconChevronLeft />
            </Button>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={m.cal_next()}
              onClick={() => step(1)}
            >
              <IconChevronRight />
            </Button>
          </div>
          <h2
            className="min-w-0 truncate text-lg leading-[1.45] font-semibold"
            aria-live="polite"
          >
            {title}
          </h2>
        </div>
        <ToggleGroup
          variant="segmented"
          value={[view]}
          onValueChange={(v) => v[0] && set({ view: v[0] })}
          aria-label={m.cal_view()}
        >
          <ToggleGroupItem value="month">{m.cal_month()}</ToggleGroupItem>
          <ToggleGroupItem value="week">{m.cal_week()}</ToggleGroupItem>
          <ToggleGroupItem value="day">{m.cal_day()}</ToggleGroupItem>
          <ToggleGroupItem value="agenda">{m.cal_agenda()}</ToggleGroupItem>
        </ToggleGroup>
      </div>

      <div className="flex flex-wrap items-start gap-6">
        <div className="min-w-0 flex-[999_1_40rem]">
          {failed ? (
            <div className="flex items-center gap-3 rounded-lg border bg-card p-4 text-sm">
              {m.track_load_failed()}
              <Button variant="outline" size="sm" onClick={reload}>
                {m.track_retry()}
              </Button>
            </div>
          ) : items === null ? (
            <Skeleton className="h-96 w-full" />
          ) : view === 'agenda' ? (
            <Agenda
              days={shown}
              byDay={byDay}
              todayKey={todayKey}
              client={client}
              actions={actions}
            />
          ) : view === 'month' ? (
            <MonthGrid
              days={shown}
              anchor={anchor}
              byDay={byDay}
              todayKey={todayKey}
              client={client}
              actions={actions}
              nextId={next?.id}
              onDate={(key) => set({ date: key })}
              onDay={openDay}
              onSlot={(date, time) => setScheduling({ date, time })}
            />
          ) : (
            <TimeGrid
              days={shown}
              byDay={byDay}
              todayKey={todayKey}
              client={client}
              actions={actions}
              nextId={next?.id}
              onDay={view === 'week' ? openDay : undefined}
              onSlot={(date, time) => setScheduling({ date, time })}
            />
          )}
        </div>

        <UpNextPanel
          upcoming={upcoming}
          earlier={earlier}
          client={client}
          actions={actions}
        />
      </div>

      <ScheduleRoundSheet
        open={scheduling !== null}
        applications={targets}
        prefill={
          scheduling?.time
            ? { date: scheduling.date, time: scheduling.time }
            : undefined
        }
        onClose={() => setScheduling(null)}
        onSubmit={async (applicationId, round: NewInterviewRound) => {
          await client.scheduleRound(applicationId, round);
          links.refresh();
          reload();
          toast.success(m.round_scheduled());
        }}
      />
      <ScheduleRoundSheet
        open={editing !== null}
        applications={targets}
        editing={editing ?? undefined}
        onClose={() => setEditing(null)}
        onSubmit={async (applicationId, round) => {
          if (!editing) return;
          await saveEdit(client, editing, {
            ...patchFrom(round, editing),
            ...(applicationId && { application_id: applicationId }),
          });
          links.refresh();
          reload();
        }}
      />
    </div>
  );
}

/** A day's column heading: weekday and date, today in the accent. */
function DayHeading({
  day,
  todayKey,
  onDay,
}: {
  day: Date;
  todayKey: string;
  onDay?: (key: string) => void;
}) {
  const key = dayKey(day);
  const today = key === todayKey;
  const past = key < todayKey;
  const number = (
    <span
      className={cn(
        'flex h-7 items-center text-lg leading-7 font-semibold tabular-nums',
        past && 'text-(--color-text-muted)',
        today &&
          'w-[1.875rem] justify-center rounded-md bg-primary text-base font-bold text-primary-foreground',
      )}
    >
      {day.getDate()}
    </span>
  );
  return (
    <div
      className={cn(
        'flex flex-col items-start gap-0.5 border-b border-l px-3 py-3',
        today && 'bg-(--color-accent-weak)',
      )}
    >
      <span
        className={cn(
          'text-xs font-medium text-(--color-text-muted)',
          today && 'font-semibold text-(--color-accent)',
        )}
      >
        {formatDay(key, { weekday: 'short' })}
        {today && ` · ${m.cal_today()}`}
      </span>
      {onDay ? (
        <button
          type="button"
          className="cursor-pointer rounded-md hover:text-(--color-accent)"
          aria-label={formatDay(key, { dateStyle: 'full' })}
          onClick={() => onDay(key)}
        >
          {number}
        </button>
      ) : (
        number
      )}
    </div>
  );
}

/** Where each timed item sits in its day column, side by side where they overlap. */
function layout(list: ScheduleItem[]) {
  const span = (LAST_HOUR - FIRST_HOUR) * HOUR_PX;
  const placed = list.map((item) => {
    const start = Date.parse(itemTime(item));
    const end =
      'ends_at' in item && item.ends_at
        ? Date.parse(item.ends_at)
        : start + 45 * 60_000;
    const top = Math.min(
      Math.max(
        0,
        (wallMinutes(new Date(start)) - FIRST_HOUR * 60) * (HOUR_PX / 60),
      ),
      span - MIN_EVENT_PX,
    );
    /* An event from Google can run past the day's last hour, or for days. */
    const height = Math.min(
      Math.max(MIN_EVENT_PX, ((end - start) / 3_600_000) * HOUR_PX),
      span - top,
    );
    return { item, top, height, lane: 0, lanes: 1 };
  });
  /* Clusters of overlapping items share the width; each takes a lane. */
  let cluster: typeof placed = [];
  let clusterEnd = -Infinity;
  const close = () => {
    const lanes = Math.max(1, ...cluster.map((p) => p.lane + 1));
    for (const p of cluster) p.lanes = lanes;
  };
  for (const p of placed) {
    if (p.top >= clusterEnd) {
      close();
      cluster = [];
    }
    const taken = new Set(
      cluster.filter((q) => q.top + q.height > p.top).map((q) => q.lane),
    );
    while (taken.has(p.lane)) p.lane += 1;
    cluster.push(p);
    clusterEnd = Math.max(clusterEnd, p.top + p.height);
  }
  close();
  return placed;
}

/** Week and day: the hours down the side, each item placed at its time. */
function TimeGrid({
  days: shown,
  byDay,
  todayKey,
  client,
  actions,
  nextId,
  onDay,
  onSlot,
}: {
  days: Date[];
  byDay: Map<string, ScheduleItem[]>;
  todayKey: string;
  client: ApplicationClient;
  actions: ItemActions;
  nextId: string | undefined;
  onDay?: (key: string) => void;
  onSlot: (date: string, time: string) => void;
}) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(timer);
  }, []);

  const hours = Array.from(
    { length: LAST_HOUR - FIRST_HOUR },
    (_, i) => FIRST_HOUR + i,
  );
  const height = hours.length * HOUR_PX;
  const allDay = shown.map((day) =>
    (byDay.get(dayKey(day)) ?? []).filter((item) => itemTime(item) === ''),
  );
  const hasAllDay = allDay.some((list) => list.length > 0);
  const columns: CSSProperties = {
    gridTemplateColumns: `3.5rem repeat(${shown.length}, minmax(5.75rem, 1fr))`,
    minWidth: shown.length > 1 ? '45rem' : undefined,
  };
  const nowTop = (wallMinutes(now) - FIRST_HOUR * 60) * (HOUR_PX / 60);

  return (
    <div className="overflow-x-auto rounded-lg border bg-card">
      <div className="grid" style={columns}>
        <div className="border-b" />
        {shown.map((day) => (
          <DayHeading
            key={dayKey(day)}
            day={day}
            todayKey={todayKey}
            onDay={onDay}
          />
        ))}

        {hasAllDay && (
          <>
            <div className="border-b px-2 py-2 text-right text-[11px] leading-4 font-medium text-(--color-text-muted)">
              {m.cal_all_day()}
            </div>
            {shown.map((day, i) => (
              <div
                key={dayKey(day)}
                className="grid content-start gap-1 border-b border-l p-1"
              >
                {allDay[i]?.map((item) => (
                  <ItemChip
                    key={itemKey(item)}
                    item={item}
                    client={client}
                    actions={actions}
                    face="chip"
                    tone={toneOf(item, nextId, now)}
                  />
                ))}
              </div>
            ))}
          </>
        )}

        <div className="flex flex-col text-right text-[11px] leading-4 font-medium text-(--color-text-muted) tabular-nums">
          {hours.map((hour) => (
            <span key={hour} className="pt-1 pr-2" style={{ height: HOUR_PX }}>
              {formatDate(Date.UTC(2000, 0, 1, hour), {
                hour: 'numeric',
                timeZone: 'UTC',
              })}
            </span>
          ))}
        </div>
        {shown.map((day) => {
          const key = dayKey(day);
          const timed = (byDay.get(key) ?? []).filter(
            (item) => itemTime(item) !== '',
          );
          const showNow = key === todayKey && nowTop >= 0 && nowTop <= height;
          return (
            <div
              key={key}
              className={cn(
                'relative border-l bg-[repeating-linear-gradient(to_bottom,transparent_0_51px,var(--color-border)_51px_52px)]',
                key === todayKey && 'bg-(--color-accent-weak)',
              )}
              style={{ height }}
            >
              {hours.map((hour) => {
                const time = `${String(hour).padStart(2, '0')}:00`;
                return (
                  <button
                    key={hour}
                    type="button"
                    tabIndex={-1}
                    aria-label={m.cal_schedule_at({
                      date: formatDay(key, { dateStyle: 'medium' }),
                      time,
                    })}
                    onClick={() => onSlot(key, time)}
                    className="absolute inset-x-0 cursor-pointer hover:bg-(--color-hover-tint)"
                    style={{
                      top: (hour - FIRST_HOUR) * HOUR_PX,
                      height: HOUR_PX - 1,
                    }}
                  />
                );
              })}
              {layout(timed).map(({ item, top, height: h, lane, lanes }) => (
                <ItemChip
                  key={itemKey(item)}
                  item={item}
                  client={client}
                  actions={actions}
                  face="block"
                  tone={toneOf(item, nextId, now)}
                  style={{
                    top,
                    height: h,
                    left: `calc(${(lane / lanes) * 100}% + 4px)`,
                    width: `calc(${100 / lanes}% - 8px)`,
                  }}
                />
              ))}
              {showNow && (
                <div
                  aria-hidden="true"
                  title={m.cal_now({
                    time: formatDate(now, {
                      hour: 'numeric',
                      minute: '2-digit',
                    }),
                  })}
                  className="pointer-events-none absolute inset-x-0 z-10 h-0.5 bg-(--color-danger)"
                  style={{ top: nowTop }}
                >
                  <span className="absolute -top-[3px] -left-1 size-2 rounded-[2px] bg-(--color-danger)" />
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

/** Month: a `grid` of labelled day cells, moved through with the arrow keys. */
function MonthGrid({
  days: shown,
  anchor,
  byDay,
  todayKey,
  client,
  actions,
  nextId,
  onDate,
  onDay,
  onSlot,
}: {
  days: Date[];
  anchor: Date;
  byDay: Map<string, ScheduleItem[]>;
  todayKey: string;
  client: ApplicationClient;
  actions: ItemActions;
  nextId: string | undefined;
  onDate: (key: string) => void;
  onDay: (key: string) => void;
  onSlot: (date: string, time: string) => void;
}) {
  const [focused, setFocused] = useState(dayKey(anchor));
  const gridRef = useRef<HTMLDivElement>(null);
  const keys = shown.map(dayKey);
  const focusKey = keys.includes(focused) ? focused : (keys[0] as string);
  const now = new Date();

  useEffect(() => {
    if (!gridRef.current?.contains(document.activeElement)) return;
    const cell = gridRef.current.querySelector<HTMLElement>(
      `[data-day="${focusKey}"]`,
    );
    /* An item reached inside the day keeps the focus it was given. */
    if (!cell?.contains(document.activeElement)) cell?.focus();
  }, [focusKey]);

  const move = (event: KeyboardEvent) => {
    const delta =
      { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[
        event.key as 'ArrowLeft'
      ] ?? 0;
    if (event.key === 't') {
      event.preventDefault();
      setFocused(todayKey);
      onDate(todayKey);
      return;
    }
    if (!delta) return;
    event.preventDefault();
    const next = dayKey(addDays(parseDay(focusKey), delta));
    setFocused(next);
    if (!keys.includes(next)) onDate(next);
  };

  const weekdays = shown.slice(0, 7);
  const month = anchor.getMonth();
  const rows: Date[][] = [];
  for (let i = 0; i < shown.length; i += 7) rows.push(shown.slice(i, i + 7));

  return (
    <div
      ref={gridRef}
      role="grid"
      aria-label={m.cal_grid_label()}
      onKeyDown={move}
      className="overflow-hidden rounded-lg border bg-card"
    >
      <div role="row" className="grid grid-cols-7 border-b">
        {weekdays.map((d) => (
          <div
            key={dayKey(d)}
            role="columnheader"
            className="px-3 py-2 text-xs font-medium text-(--color-text-muted)"
          >
            {formatDay(dayKey(d), { weekday: 'short' })}
          </div>
        ))}
      </div>
      {rows.map((row, i) => (
        <div
          key={i}
          role="row"
          className="grid grid-cols-7 divide-x border-b last:border-b-0"
        >
          {row.map((day) => {
            const key = dayKey(day);
            const list = byDay.get(key) ?? [];
            const outside = day.getMonth() !== month;
            const today = key === todayKey;
            /* What the owner arranged is never hidden behind a suggestion. */
            const shownItems =
              list.length > 3
                ? [...list]
                    .sort(
                      (a, b) => Number(isSuggested(a)) - Number(isSuggested(b)),
                    )
                    .slice(0, 3)
                : list;
            return (
              <div
                key={key}
                role="gridcell"
                data-day={key}
                tabIndex={key === focusKey ? 0 : -1}
                aria-selected={key === focusKey}
                aria-label={`${formatDay(key, { dateStyle: 'full' })}, ${m.cal_day_count({ count: list.length })}`}
                onFocus={() => setFocused(key)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && e.target === e.currentTarget) {
                    e.preventDefault();
                    onSlot(key, '09:00');
                  }
                }}
                className={cn(
                  'group/day relative grid min-h-28 min-w-0 content-start gap-1 p-1.5 outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset',
                  outside &&
                    'bg-[color-mix(in_oklab,var(--color-surface-2)_50%,transparent)] text-(--color-text-muted)',
                  today && 'bg-(--color-accent-weak)',
                )}
              >
                <div className="flex items-center justify-between">
                  <button
                    type="button"
                    tabIndex={-1}
                    aria-label={formatDay(key, { dateStyle: 'full' })}
                    onClick={() => onDay(key)}
                    className={cn(
                      'flex h-6 min-w-6 cursor-pointer items-center justify-center rounded-md px-1 text-xs font-semibold tabular-nums hover:bg-(--color-surface-2)',
                      today &&
                        'bg-primary font-bold text-primary-foreground hover:bg-primary',
                    )}
                  >
                    {day.getDate()}
                  </button>
                  <button
                    type="button"
                    tabIndex={-1}
                    aria-label={m.cal_schedule_on({
                      date: formatDay(key, { dateStyle: 'medium' }),
                    })}
                    onClick={() => onSlot(key, '09:00')}
                    className="flex size-6 items-center justify-center rounded-md text-(--color-text-muted) opacity-0 transition-opacity group-hover/day:opacity-100 hover:bg-(--color-surface-2) focus-visible:opacity-100"
                  >
                    <IconPlus className="size-3.5" />
                  </button>
                </div>
                {shownItems.map((item) => (
                  <ItemChip
                    key={itemKey(item)}
                    item={item}
                    client={client}
                    actions={actions}
                    face="chip"
                    tone={toneOf(item, nextId, now)}
                  />
                ))}
                {list.length > shownItems.length && (
                  <button
                    type="button"
                    tabIndex={-1}
                    className="text-left text-xs font-medium text-(--color-text-muted) hover:underline"
                    onClick={() => onDay(key)}
                  >
                    {m.cal_more({ count: list.length - shownItems.length })}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}

/** The coming days as rows, "Today" and "Tomorrow" named; Join on every round. */
function Agenda({
  days: shown,
  byDay,
  todayKey,
  client,
  actions,
}: {
  days: Date[];
  byDay: Map<string, ScheduleItem[]>;
  todayKey: string;
  client: ApplicationClient;
  actions: ItemActions;
}) {
  const tomorrowKey = dayKey(addDays(parseDay(todayKey), 1));
  const withItems = shown.filter((d) => byDay.has(dayKey(d)));
  const now = new Date();
  if (withItems.length === 0) {
    return (
      <div className="grid justify-items-center gap-2 rounded-lg border border-dashed bg-card p-10 text-center">
        <p className="font-semibold">{m.cal_empty_title()}</p>
        <p className="text-sm text-(--color-text-muted)">{m.cal_empty()}</p>
      </div>
    );
  }
  return (
    <ol className="grid gap-6">
      {withItems.map((day) => {
        const key = dayKey(day);
        const heading =
          key === todayKey
            ? m.cal_today()
            : key === tomorrowKey
              ? m.cal_tomorrow()
              : formatDay(key, {
                  weekday: 'long',
                  day: 'numeric',
                  month: 'long',
                });
        return (
          <li key={key} className="grid gap-2">
            <h3
              className={cn(
                'text-[11px] leading-4 font-semibold tracking-[0.06em] text-(--color-text-muted) uppercase',
                key === todayKey && 'text-(--color-accent)',
              )}
            >
              {heading}
            </h3>
            <ul className="divide-y overflow-hidden rounded-lg border bg-card">
              {(byDay.get(key) ?? []).map((item) => (
                <li
                  key={itemKey(item)}
                  className={cn(
                    'flex min-w-0 items-center gap-3 px-4 py-3',
                    isSuggested(item) &&
                      'flex-wrap bg-[color-mix(in_oklab,var(--color-surface-2)_60%,transparent)]',
                  )}
                >
                  <ItemChip
                    item={item}
                    client={client}
                    actions={actions}
                    face="row"
                    tone={rowToneOf(item, now)}
                  />
                  {item.type === 'interview' &&
                    item.meeting_url &&
                    item.status === 'scheduled' && (
                      <a
                        href={item.meeting_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={buttonVariants({ size: 'sm' })}
                      >
                        <IconVideo />
                        {m.round_join()}
                      </a>
                    )}
                  {item.type === 'suggestion' && (
                    <SuggestionActions item={item} actions={actions} />
                  )}
                </li>
              ))}
            </ul>
          </li>
        );
      })}
    </ol>
  );
}

/** The rounds ahead: the next one in full, the few after it, and the last one held. */
function UpNextPanel({
  upcoming,
  earlier,
  client,
  actions,
}: {
  upcoming: Interview[];
  earlier: Interview | undefined;
  client: ApplicationClient;
  actions: ItemActions;
}) {
  const [next, ...later] = upcoming;
  const dayWord = (at: string) => soonLabel(at).split(',')[0];
  return (
    <aside
      aria-label={m.cal_up_next()}
      className="grid min-w-0 flex-[1_1_16rem] grid-cols-1 content-start gap-3"
    >
      <h2 className="text-[11px] leading-4 font-semibold tracking-[0.06em] text-(--color-text-muted) uppercase">
        {m.cal_up_next()}
      </h2>
      {next ? (
        <article className="grid grid-cols-1 gap-3 rounded-lg border bg-card p-4">
          <div className="flex items-center gap-2.5">
            <span
              aria-hidden="true"
              className="flex size-8 flex-none items-center justify-center rounded-(--radius-sm) bg-(--color-accent-weak) text-sm font-bold text-(--color-accent-ink)"
            >
              {initialOf(next)}
            </span>
            <div className="flex min-w-0 flex-col">
              <h3 className="truncate text-[0.9375rem] leading-[1.45] font-semibold">
                {next.company ? next.title : roundName(next)}
              </h3>
              <span className="truncate text-[0.8125rem] text-(--color-text-muted)">
                {next.company
                  ? `${next.company} · ${roundName(next)}`
                  : kindLabel(next.kind)}
              </span>
            </div>
          </div>
          <p className="flex items-center justify-between gap-2 text-[0.8125rem]">
            <span className="font-semibold text-(--color-warning-ink)">
              {dayWord(next.starts_at)}
            </span>
            <span className="font-medium tabular-nums">
              {shortWhen(next.starts_at)}
            </span>
          </p>
          <div className="flex flex-wrap gap-2">
            {next.meeting_url && (
              <a
                href={next.meeting_url}
                target="_blank"
                rel="noopener noreferrer"
                className={cn(buttonVariants({ size: 'sm' }), 'flex-1')}
              >
                <IconVideo />
                {m.round_join()}
              </a>
            )}
            {next.application_id ? (
              <Link
                to={`/applications/${encodeURIComponent(next.application_id)}?tab=interviews`}
                className={cn(
                  buttonVariants({ size: 'sm', variant: 'outline' }),
                  'flex-1',
                )}
              >
                <IconFileText />
                {m.cal_view_application()}
              </Link>
            ) : (
              <Button
                size="sm"
                variant="outline"
                className="flex-1"
                onClick={() => actions.open(next)}
              >
                <IconPencil />
                {m.track_edit()}
              </Button>
            )}
          </div>
        </article>
      ) : (
        <p className="rounded-lg border border-dashed bg-card p-4 text-sm text-(--color-text-muted)">
          {m.cal_up_next_empty()}
        </p>
      )}
      {later.slice(0, 3).map((round) => (
        <RoundPopover
          key={round.id}
          round={round}
          client={client}
          onEdit={() => actions.open(round)}
          onDelete={() => actions.remove(round)}
          render={
            <button
              type="button"
              className="flex min-w-0 cursor-pointer items-center gap-2.5 rounded-lg border bg-card px-4 py-3 text-start text-(--color-text) hover:border-(--color-border-hover)"
            />
          }
        >
          <span
            aria-hidden="true"
            className="flex size-8 flex-none items-center justify-center rounded-(--radius-sm) bg-(--color-accent-weak) text-sm font-bold text-(--color-accent-ink)"
          >
            {initialOf(round)}
          </span>
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="truncate text-sm font-semibold">
              {round.company
                ? `${round.title} · ${round.company}`
                : roundName(round)}
            </span>
            <span className="text-xs font-medium text-(--color-text-muted) tabular-nums">
              {shortWhen(round.starts_at)}
            </span>
          </span>
        </RoundPopover>
      ))}
      {earlier && (
        <p className="mt-1 text-xs font-medium text-(--color-text-muted)">
          {m.cal_earlier({
            when: shortWhen(earlier.starts_at),
            company: ownerOf(earlier),
          })}
        </p>
      )}
    </aside>
  );
}

/** One item on the calendar; opening it shows its details and actions. */
function ItemChip({
  item,
  client,
  actions,
  face,
  tone,
  style,
}: {
  item: ScheduleItem;
  client: ApplicationClient;
  actions: ItemActions;
  face: Face;
  tone: string;
  style?: CSSProperties;
}) {
  if (item.type === 'deadline') {
    return (
      <Link
        to={`/applications/${encodeURIComponent(item.application_id)}`}
        className={cn(
          'flex min-w-0 items-center gap-1.5 rounded-md px-1.5 py-0.5 text-xs font-medium hover:bg-(--color-surface-2)',
          tone,
          face === 'row' &&
            'flex-1 border-0 bg-transparent p-0 text-sm hover:bg-transparent',
        )}
      >
        <IconFlag
          className="size-3.5 shrink-0 text-(--color-warning-ink)"
          aria-hidden="true"
        />
        <span className="truncate">
          {m.cal_deadline({ company: item.company })}
        </span>
      </Link>
    );
  }
  if (item.type === 'reminder') {
    return (
      <ReminderChip
        item={item}
        client={client}
        face={face}
        tone={tone}
        style={style}
      />
    );
  }
  if (item.type === 'suggestion') {
    return (
      <SuggestionChip
        item={item}
        actions={actions}
        face={face}
        className={cn(
          face !== 'block' && faceClass(face),
          /* On a phone its actions take the line below. */
          face === 'row' && 'max-sm:basis-full',
          tone,
        )}
        style={style}
      />
    );
  }
  return (
    <InterviewChip
      item={item}
      client={client}
      actions={actions}
      face={face}
      tone={tone}
      style={style}
    />
  );
}

/** The trigger's shape per face; the tone colours it. */
const faceClass = (face: Face) =>
  face === 'block'
    ? 'absolute z-[1] flex cursor-pointer flex-col items-start gap-0.5 overflow-hidden rounded-md px-2 py-1.5 text-left'
    : face === 'row'
      ? 'flex min-w-0 flex-1 cursor-pointer items-center gap-2 p-0 text-left text-sm'
      : 'flex min-w-0 cursor-pointer items-center gap-1 rounded-md px-1.5 py-0.5 text-left text-xs font-medium';

function ReminderChip({
  item,
  client,
  face,
  tone,
  style,
}: {
  item: Reminder;
  client: ApplicationClient;
  face: Face;
  tone: string;
  style?: CSSProperties;
}) {
  const upNext = useUpNext();
  const [status, setStatus] = useState(item.status);
  const done = status === 'done';
  const act = (work: () => Promise<unknown>, after?: () => void) =>
    void work()
      .then(() => {
        after?.();
        upNext.refresh();
      })
      .catch(() => toast.error(m.track_action_failed()));
  const time = 'at' in item.due ? timeOf(item.due.at) : undefined;
  return (
    <Popover>
      <PopoverTrigger
        render={
          <button
            type="button"
            tabIndex={face === 'chip' ? -1 : 0}
            style={style}
            className={cn(
              faceClass(face),
              tone,
              done && 'text-(--color-text-muted) line-through',
            )}
          />
        }
      >
        {face === 'block' ? (
          <>
            <span className="flex max-w-full items-center gap-1.5 text-xs font-semibold">
              <IconBell className="size-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate">{item.title}</span>
            </span>
            {time && (
              <span className="text-[11px] font-medium tabular-nums">
                {time}
              </span>
            )}
          </>
        ) : (
          <>
            <IconBell
              className="size-3.5 shrink-0 text-(--color-text-muted)"
              aria-hidden="true"
            />
            {time && <span className="shrink-0 tabular-nums">{time}</span>}
            <span className="truncate">{item.title}</span>
          </>
        )}
      </PopoverTrigger>
      <PopoverContent align="start" className="w-72 gap-3">
        <p className="font-medium">{item.title}</p>
        <p className="text-sm text-muted-foreground">
          {'at' in item.due
            ? formatDate(item.due.at, {
                weekday: 'short',
                day: 'numeric',
                month: 'short',
                hour: 'numeric',
                minute: '2-digit',
              })
            : formatDay(item.due.date, {
                weekday: 'short',
                day: 'numeric',
                month: 'short',
              })}
        </p>
        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={() =>
              act(
                () => client.completeReminder(item.id, !done),
                () => setStatus(done ? 'open' : 'done'),
              )
            }
          >
            <IconCheck />
            {done ? m.reminder_reopen() : m.reminder_done()}
          </Button>
          {!done && (
            <Button
              size="sm"
              variant="ghost"
              onClick={() =>
                act(() => client.snoozeReminder(item.id, 1, activeZone()))
              }
            >
              {m.reminder_snooze_days({ days: 1 })}
            </Button>
          )}
          {item.application_id && (
            <Link
              to={`/applications/${encodeURIComponent(item.application_id)}`}
              className={buttonVariants({ size: 'sm', variant: 'ghost' })}
            >
              {m.track_open_application()}
            </Link>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}

function InterviewChip({
  item,
  client,
  actions,
  face,
  tone,
  style,
}: {
  item: Interview;
  client: ApplicationClient;
  actions: ItemActions;
  face: Face;
  tone: string;
  style?: CSSProperties;
}) {
  const Glyph = KIND_ICONS[item.kind];
  const cancelled = item.status === 'cancelled';
  const completed = item.status === 'completed';
  return (
    <RoundPopover
      round={item}
      client={client}
      onEdit={() => actions.open(item)}
      onDelete={() => actions.remove(item)}
      render={
        <button
          type="button"
          /* A round with no application is reached only from here. */
          tabIndex={face === 'chip' && item.application_id ? -1 : 0}
          style={style}
          className={cn(faceClass(face), tone)}
        />
      }
    >
      {face === 'block' ? (
        <>
          <span className="flex max-w-full items-center gap-1.5 text-xs font-semibold">
            <Glyph className="size-3.5 shrink-0" aria-hidden="true" />
            <span className="truncate">{ownerOf(item)}</span>
          </span>
          <span className="max-w-full truncate text-[11px] font-medium tabular-nums">
            {timeOf(item.starts_at)}
            {completed && ` · ${m.round_status_completed()}`}
            {cancelled && ` · ${m.round_status_cancelled()}`}
          </span>
        </>
      ) : (
        <>
          <Glyph
            className={cn(
              'size-3.5 shrink-0',
              face === 'row' && 'text-(--color-accent)',
            )}
            aria-hidden="true"
          />
          <span className="shrink-0 tabular-nums">
            {timeOf(item.starts_at)}
          </span>
          <span className="truncate font-semibold">{ownerOf(item)}</span>
          {face === 'row' && item.company && (
            <span className="truncate text-(--color-text-muted)">
              · {roundName(item)}
            </span>
          )}
        </>
      )}
    </RoundPopover>
  );
}
