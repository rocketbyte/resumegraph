import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
} from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import {
  IconBell,
  IconBriefcase,
  IconCheck,
  IconCalendarPlus,
  IconChevronLeft,
  IconChevronRight,
  IconClipboardText,
  IconCode,
  IconDownload,
  IconExternalLink,
  IconFlag,
  IconPhone,
  IconPlus,
  IconUsers,
  IconVideo,
  type Icon as TablerIcon,
} from '@tabler/icons-react';
import type {
  ApplicationSummary,
  InterviewKind,
  NewInterviewRound,
  ScheduleItem,
} from '@cvgs/core';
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
import {
  addDays,
  dayKey,
  days,
  formatLabel,
  kindLabel,
  monthGrid,
  parseDay,
  roundWhen,
  saveBlob,
  startOfWeek,
  timeOf,
  viewerZone,
} from '../features/interviews/rounds.js';
import { useUpNext } from '../features/reminders/upNext.js';
import { formatDate, m } from '../i18n/index.js';

export interface CalendarProps {
  /** Injectable for tests; defaults to the shell's client. */
  client?: ApplicationClient;
}

type View = 'month' | 'week' | 'agenda';
const VIEWS: readonly View[] = ['month', 'week', 'agenda'];
const AGENDA_DAYS = 30;
const FIRST_HOUR = 7;
const LAST_HOUR = 21;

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

const itemDay = (item: ScheduleItem) =>
  item.type === 'deadline'
    ? item.date
    : item.type === 'reminder'
      ? 'date' in item.due
        ? item.due.date
        : dayKey(new Date(item.due.at))
      : dayKey(new Date(item.starts_at));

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

/** The days a view shows, and the range read for them. */
function rangeOf(view: View, anchor: Date): Date[] {
  if (view === 'month') return monthGrid(anchor);
  if (view === 'week') {
    const start = startOfWeek(anchor);
    return days(start, addDays(start, 6));
  }
  return days(anchor, addDays(anchor, AGENDA_DAYS - 1));
}

/**
 * Calendar: every round and deadline across active applications, as a month,
 * a week or an agenda — held in the address. No calendar library: three views
 * over one list of days.
 */
export function Calendar({ client: injected }: CalendarProps) {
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
  const todayKey = dayKey(new Date());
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
  const from = first.toISOString();
  const to = addDays(last, 1).toISOString();

  const [items, setItems] = useState<ScheduleItem[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [generation, setGeneration] = useState(0);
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
  }, [client, from, to, generation]);

  const byDay = useMemo(() => {
    const map = new Map<string, ScheduleItem[]>();
    for (const item of items ?? []) {
      const key = itemDay(item);
      map.set(key, [...(map.get(key) ?? []), item]);
    }
    for (const list of map.values()) {
      list.sort((a, b) => itemTime(a).localeCompare(itemTime(b)));
    }
    return map;
  }, [items]);

  /* Scheduling: the applications are read when the sheet first opens. */
  const [scheduling, setScheduling] = useState<{
    date: string;
    time: string;
  } | null>(null);
  const [applications, setApplications] = useState<ApplicationSummary[]>([]);
  useEffect(() => {
    if (!scheduling || applications.length > 0) return;
    client
      .list({ limit: 200 })
      .then((page) => setApplications(page.items))
      .catch(() => toast.error(m.track_load_failed()));
  }, [client, scheduling, applications.length]);

  const step = (direction: 1 | -1) => {
    const next =
      view === 'month'
        ? new Date(anchor.getFullYear(), anchor.getMonth() + direction, 1)
        : addDays(anchor, direction * (view === 'week' ? 7 : AGENDA_DAYS));
    set({ date: dayKey(next) });
  };

  const title =
    view === 'month'
      ? formatDate(anchor, { month: 'long', year: 'numeric' })
      : `${formatDate(first, { day: 'numeric', month: 'short' })} – ${formatDate(last, { day: 'numeric', month: 'short', year: 'numeric' })}`;

  return (
    <div className="section">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="grid gap-1">
          <h1 className="font-heading text-3xl font-semibold tracking-tight">
            {m.nav_calendar()}
          </h1>
          <p className="text-muted-foreground">{m.cal_lede()}</p>
        </div>
        <Button onClick={() => setScheduling({ date: todayKey, time: '' })}>
          <IconPlus />
          {m.round_schedule()}
        </Button>
      </header>

      <div className="flex flex-wrap items-center gap-2">
        <div className="flex items-center gap-1">
          <Button
            variant="outline"
            size="icon-sm"
            aria-label={m.cal_previous()}
            onClick={() => step(-1)}
          >
            <IconChevronLeft />
          </Button>
          <Button
            variant="outline"
            size="icon-sm"
            aria-label={m.cal_next()}
            onClick={() => step(1)}
          >
            <IconChevronRight />
          </Button>
        </div>
        <h2
          className="min-w-0 flex-1 font-heading text-lg font-medium"
          aria-live="polite"
        >
          {title}
        </h2>
        <Button variant="outline" size="sm" onClick={() => set({ date: null })}>
          {m.cal_today()}
        </Button>
        <ToggleGroup
          variant="outline"
          value={[view]}
          onValueChange={(v) => v[0] && set({ view: v[0] })}
          aria-label={m.cal_view()}
        >
          <ToggleGroupItem value="month">{m.cal_month()}</ToggleGroupItem>
          <ToggleGroupItem value="week">{m.cal_week()}</ToggleGroupItem>
          <ToggleGroupItem value="agenda">{m.cal_agenda()}</ToggleGroupItem>
        </ToggleGroup>
      </div>

      {failed ? (
        <div className="flex items-center gap-3 rounded-xl border p-4 text-sm">
          {m.track_load_failed()}
          <Button
            variant="outline"
            size="sm"
            onClick={() => setGeneration((g) => g + 1)}
          >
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
        />
      ) : (
        <DayGrid
          view={view}
          days={shown}
          anchor={anchor}
          byDay={byDay}
          todayKey={todayKey}
          client={client}
          onDate={(key) => set({ date: key })}
          onSlot={(date, time) => setScheduling({ date, time })}
        />
      )}

      <ScheduleRoundSheet
        open={scheduling !== null}
        applications={applications.map((a) => ({
          id: a.id,
          title: a.title,
          company: a.company,
        }))}
        prefill={
          scheduling?.time
            ? { date: scheduling.date, time: scheduling.time }
            : undefined
        }
        onClose={() => setScheduling(null)}
        onSubmit={async (applicationId, round: NewInterviewRound) => {
          await client.scheduleRound(applicationId, round);
          links.refresh();
          setGeneration((g) => g + 1);
          toast.success(m.round_scheduled());
        }}
      />
    </div>
  );
}

/** Month and week: a `grid` of labelled day cells, moved through with the arrow keys. */
function DayGrid({
  view,
  days: shown,
  anchor,
  byDay,
  todayKey,
  client,
  onDate,
  onSlot,
}: {
  view: 'month' | 'week';
  days: Date[];
  anchor: Date;
  byDay: Map<string, ScheduleItem[]>;
  todayKey: string;
  client: ApplicationClient;
  onDate: (key: string) => void;
  onSlot: (date: string, time: string) => void;
}) {
  const [focused, setFocused] = useState(dayKey(anchor));
  const gridRef = useRef<HTMLDivElement>(null);
  const keys = shown.map(dayKey);
  const focusKey = keys.includes(focused) ? focused : (keys[0] as string);

  useEffect(() => {
    if (!gridRef.current?.contains(document.activeElement)) return;
    gridRef.current
      ?.querySelector<HTMLElement>(`[data-day="${focusKey}"]`)
      ?.focus();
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
    if (!delta || (view === 'week' && Math.abs(delta) === 7)) return;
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
      className="overflow-hidden rounded-xl border"
    >
      <div role="row" className="grid grid-cols-7 border-b bg-muted/40">
        {weekdays.map((d) => (
          <div
            key={dayKey(d)}
            role="columnheader"
            className="px-2 py-1.5 text-xs font-medium text-muted-foreground"
          >
            {formatDate(d, { weekday: 'short' })}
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
            const outside = view === 'month' && day.getMonth() !== month;
            const shownItems = view === 'month' ? list.slice(0, 3) : list;
            return (
              <div
                key={key}
                role="gridcell"
                data-day={key}
                tabIndex={key === focusKey ? 0 : -1}
                aria-selected={key === focusKey}
                aria-label={`${formatDate(day, { dateStyle: 'full' })}, ${m.cal_day_count({ count: list.length })}`}
                onFocus={() => setFocused(key)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && e.target === e.currentTarget) {
                    e.preventDefault();
                    onSlot(key, '09:00');
                  }
                }}
                className={cn(
                  'group/day relative grid content-start gap-1 p-1.5 outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset',
                  view === 'month' ? 'min-h-28' : 'min-h-72',
                  outside && 'bg-muted/30 text-muted-foreground',
                )}
              >
                <div className="flex items-center justify-between">
                  <span
                    className={cn(
                      'flex size-6 items-center justify-center rounded-full text-xs',
                      key === todayKey &&
                        'bg-primary font-medium text-primary-foreground',
                    )}
                  >
                    {day.getDate()}
                  </span>
                  <button
                    type="button"
                    tabIndex={-1}
                    aria-label={m.cal_schedule_on({
                      date: formatDate(day, { dateStyle: 'medium' }),
                    })}
                    onClick={() => onSlot(key, '09:00')}
                    className="flex size-6 items-center justify-center rounded-md text-muted-foreground opacity-0 transition-opacity group-hover/day:opacity-100 hover:bg-muted focus-visible:opacity-100"
                  >
                    <IconPlus className="size-3.5" />
                  </button>
                </div>
                {shownItems.map((item) => (
                  <ItemChip key={itemKey(item)} item={item} client={client} />
                ))}
                {list.length > shownItems.length && (
                  <button
                    type="button"
                    tabIndex={-1}
                    className="text-left text-xs text-muted-foreground hover:underline"
                    onClick={() => onDate(key)}
                  >
                    {m.cal_more({ count: list.length - shownItems.length })}
                  </button>
                )}
                {view === 'week' && (
                  <div className="mt-auto grid gap-0.5 pt-2">
                    {Array.from(
                      { length: LAST_HOUR - FIRST_HOUR },
                      (_, h) => FIRST_HOUR + h,
                    ).map((hour) => {
                      const time = `${String(hour).padStart(2, '0')}:00`;
                      return (
                        <button
                          key={hour}
                          type="button"
                          tabIndex={-1}
                          aria-label={m.cal_schedule_at({
                            date: formatDate(day, { dateStyle: 'medium' }),
                            time,
                          })}
                          onClick={() => onSlot(key, time)}
                          className="h-5 rounded text-left text-[10px] text-transparent hover:bg-muted hover:text-muted-foreground"
                        >
                          {time}
                        </button>
                      );
                    })}
                  </div>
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
}: {
  days: Date[];
  byDay: Map<string, ScheduleItem[]>;
  todayKey: string;
  client: ApplicationClient;
}) {
  const tomorrowKey = dayKey(addDays(parseDay(todayKey), 1));
  const withItems = shown.filter((d) => byDay.has(dayKey(d)));
  if (withItems.length === 0) {
    return (
      <div className="grid justify-items-center gap-2 rounded-xl border border-dashed p-10 text-center">
        <p className="font-medium">{m.cal_empty_title()}</p>
        <p className="text-sm text-muted-foreground">{m.cal_empty()}</p>
      </div>
    );
  }
  return (
    <ol className="grid gap-5">
      {withItems.map((day) => {
        const key = dayKey(day);
        const heading =
          key === todayKey
            ? m.cal_today()
            : key === tomorrowKey
              ? m.cal_tomorrow()
              : formatDate(day, {
                  weekday: 'long',
                  day: 'numeric',
                  month: 'long',
                });
        return (
          <li key={key} className="grid gap-2">
            <h3 className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
              {heading}
            </h3>
            <ul className="grid gap-2">
              {(byDay.get(key) ?? []).map((item) => (
                <li
                  key={itemKey(item)}
                  className="flex items-center gap-3 rounded-xl border p-3"
                >
                  <ItemChip item={item} client={client} wide />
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
                </li>
              ))}
            </ul>
          </li>
        );
      })}
    </ol>
  );
}

/** One item on the calendar; opening it shows its details and actions. */
function ItemChip({
  item,
  client,
  wide = false,
}: {
  item: ScheduleItem;
  client: ApplicationClient;
  wide?: boolean;
}) {
  if (item.type === 'deadline') {
    return (
      <Link
        to={`/applications/${encodeURIComponent(item.application_id)}`}
        className={cn(
          'flex min-w-0 items-center gap-1 rounded-md border border-dashed px-1.5 py-0.5 text-xs text-foreground hover:bg-muted',
          wide && 'flex-1 border-0 p-0 text-sm hover:bg-transparent',
        )}
      >
        <IconFlag
          className="size-3.5 shrink-0 text-amber-600"
          aria-hidden="true"
        />
        <span className="truncate">
          {m.cal_deadline({ company: item.company })}
        </span>
      </Link>
    );
  }
  if (item.type === 'reminder') {
    return <ReminderChip item={item} client={client} wide={wide} />;
  }
  return <InterviewChip item={item} client={client} wide={wide} />;
}

function ReminderChip({
  item,
  client,
  wide,
}: {
  item: Reminder;
  client: ApplicationClient;
  wide: boolean;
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
  return (
    <Popover>
      <PopoverTrigger
        render={
          <button
            type="button"
            tabIndex={wide ? 0 : -1}
            className={cn(
              'flex min-w-0 items-center gap-1 rounded-md bg-muted px-1.5 py-0.5 text-left text-xs text-foreground hover:bg-muted/70',
              done && 'text-muted-foreground line-through',
              wide && 'flex-1 bg-transparent p-0 text-sm hover:bg-transparent',
            )}
          />
        }
      >
        <IconBell
          className="size-3.5 shrink-0 text-muted-foreground"
          aria-hidden="true"
        />
        {'at' in item.due && (
          <span className="shrink-0 tabular-nums">{timeOf(item.due.at)}</span>
        )}
        <span className="truncate">{item.title}</span>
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
            : formatDate(`${item.due.date}T12:00:00`, {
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
                act(() => client.snoozeReminder(item.id, 1, viewerZone()))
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
  wide,
}: {
  item: Interview;
  client: ApplicationClient;
  wide: boolean;
}) {
  const Glyph = KIND_ICONS[item.kind];
  const cancelled = item.status === 'cancelled';
  const name = item.round_title ?? kindLabel(item.kind);
  const when = roundWhen(item);
  return (
    <Popover>
      <PopoverTrigger
        render={
          <button
            type="button"
            tabIndex={wide ? 0 : -1}
            className={cn(
              'flex min-w-0 items-center gap-1 rounded-md bg-primary/10 px-1.5 py-0.5 text-left text-xs text-foreground hover:bg-primary/15',
              cancelled && 'bg-muted text-muted-foreground line-through',
              wide && 'flex-1 bg-transparent p-0 text-sm hover:bg-transparent',
            )}
          />
        }
      >
        <Glyph className="size-3.5 shrink-0 text-primary" aria-hidden="true" />
        <span className="shrink-0 tabular-nums">{timeOf(item.starts_at)}</span>
        <span className="truncate font-medium">{item.company}</span>
        {wide && (
          <span className="truncate text-muted-foreground">· {name}</span>
        )}
      </PopoverTrigger>
      <PopoverContent align="start" className="w-80 gap-3">
        <div className="grid gap-0.5">
          <p className="font-medium">
            {name}
            {cancelled && ` · ${m.round_status_cancelled()}`}
          </p>
          <p className="text-sm text-muted-foreground">
            {item.title} — {item.company}
          </p>
        </div>
        <p className="text-sm">
          {when.local}
          {when.own && (
            <span className="block text-xs text-muted-foreground">
              {when.own}
            </span>
          )}
        </p>
        {item.format && (
          <p className="text-sm text-muted-foreground">
            {formatLabel(item.format)}
          </p>
        )}
        <div className="flex flex-wrap gap-2">
          {item.meeting_url && !cancelled && (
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
          <Link
            to={`/applications/${encodeURIComponent(item.application_id)}?tab=interviews`}
            className={buttonVariants({ size: 'sm', variant: 'outline' })}
          >
            <IconExternalLink />
            {m.track_open_application()}
          </Link>
          <Button
            size="sm"
            variant="outline"
            onClick={() =>
              void client
                .roundCalendarFile(item.id)
                .then((blob) => saveBlob(blob, 'interview.ics'))
                .catch(() => toast.error(m.track_action_failed()))
            }
          >
            <IconDownload />
            {m.round_download_ics()}
          </Button>
          <Link
            to={`/applications/${encodeURIComponent(item.application_id)}?tab=interviews`}
            className={buttonVariants({ size: 'sm', variant: 'ghost' })}
          >
            <IconCalendarPlus />
            {m.track_edit()}
          </Link>
        </div>
      </PopoverContent>
    </Popover>
  );
}
