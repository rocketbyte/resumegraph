import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import {
  IconBell,
  IconCheck,
  IconChevronDown,
  IconClock,
  IconDotsVertical,
  IconFlag,
  IconPlus,
  IconTrash,
  IconVideo,
} from '@tabler/icons-react';
import type { ReminderView, Suggestion, UpNextItem } from '@resumegraph/core';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';
import type { ApplicationClient } from '../../api.js';
import { formatDate, m } from '../../i18n/index.js';
import { kindLabel, timeOf, viewerZone } from '../interviews/rounds.js';
import { useUpNext } from './upNext.js';

const SHOWN = 5;
const COLLAPSE_KEY = 'cvgs.up-next.collapsed';

function remembered(): boolean {
  try {
    return localStorage.getItem(COLLAPSE_KEY) === '1';
  } catch {
    return false;
  }
}

function remember(collapsed: boolean) {
  try {
    localStorage.setItem(COLLAPSE_KEY, collapsed ? '1' : '0');
  } catch {
    /* Remembered for this visit only. */
  }
}

/** What a suggestion says, in the owner's language. */
export function suggestionText(s: Suggestion): string {
  switch (s.kind) {
    case 'follow_up':
      return m.suggest_follow_up({ company: s.company, days: s.days ?? 0 });
    case 'thank_you':
      return m.suggest_thank_you({ company: s.company });
    case 'deadline':
      return m.suggest_deadline({
        company: s.company,
        date: formatDate(`${s.due_date}T12:00:00`, {
          weekday: 'short',
          day: 'numeric',
          month: 'short',
        }),
      });
    case 'record_outcome':
      return m.suggest_record_outcome({ company: s.company });
    case 'close_out':
      return m.suggest_close_out({ company: s.company, days: s.days ?? 0 });
  }
}

const acceptLabel = (s: Suggestion) =>
  ({
    follow_up: m.suggest_accept_reminder,
    thank_you: m.suggest_accept_reminder,
    deadline: m.suggest_accept_open,
    record_outcome: m.suggest_accept_record,
    close_out: m.suggest_accept_close,
  })[s.kind]();

/** The reminder a follow-up or thank-you becomes, worded here. */
const reminderTitle = (s: Suggestion) =>
  s.kind === 'thank_you'
    ? m.suggest_thank_you({ company: s.company })
    : m.suggest_reminder_follow_up({ company: s.company });

function dueText(reminder: ReminderView) {
  return 'at' in reminder.due
    ? timeOf(reminder.due.at, viewerZone())
    : formatDate(`${reminder.due.date}T12:00:00`, {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
      });
}

/** One row with its own action: join, done, snooze, accept or dismiss. */
export function UpNextRow({
  item,
  client,
  onChanged,
  showApplication = true,
}: {
  item: UpNextItem;
  client: ApplicationClient;
  onChanged: () => void;
  showApplication?: boolean;
}) {
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const run = async (work: () => Promise<unknown>) => {
    setBusy(true);
    try {
      await work();
      onChanged();
    } catch {
      toast.error(m.track_action_failed());
    } finally {
      setBusy(false);
    }
  };

  if (item.type === 'round') {
    return (
      <li className="flex items-center gap-3 py-2">
        <IconClock
          className="size-4 shrink-0 text-primary"
          aria-hidden="true"
        />
        <Link
          to={`/applications/${encodeURIComponent(item.application_id)}?tab=interviews`}
          className="min-w-0 flex-1 truncate text-sm text-foreground hover:underline"
        >
          <span className="font-medium tabular-nums">
            {timeOf(item.starts_at)}
          </span>{' '}
          {item.round_title ?? kindLabel(item.kind)}
          {showApplication && (
            <span className="text-muted-foreground"> — {item.company}</span>
          )}
        </Link>
        {item.meeting_url && (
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
    );
  }

  if (item.type === 'reminder') {
    const { reminder } = item;
    const done = reminder.status === 'done';
    return (
      <li className="flex items-center gap-3 py-2">
        <IconBell
          className="size-4 shrink-0 text-muted-foreground"
          aria-hidden="true"
        />
        <div className="grid min-w-0 flex-1">
          <span
            className={cn(
              'truncate text-sm',
              done && 'text-muted-foreground line-through',
            )}
          >
            {reminder.title}
          </span>
          <span className="text-xs text-muted-foreground">
            {dueText(reminder)}
            {showApplication && item.company && ` · ${item.company}`}
          </span>
        </div>
        <Button
          size="sm"
          variant="outline"
          disabled={busy}
          onClick={() =>
            void run(() => client.completeReminder(reminder.id, !done))
          }
        >
          <IconCheck />
          {done ? m.reminder_reopen() : m.reminder_done()}
        </Button>
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <Button
                variant="ghost"
                size="icon-sm"
                disabled={busy}
                aria-label={m.reminder_actions({ title: reminder.title })}
              />
            }
          >
            <IconDotsVertical />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuGroup>
              <DropdownMenuLabel>{m.reminder_snooze()}</DropdownMenuLabel>
              {([1, 3, 7] as const).map((days) => (
                <DropdownMenuItem
                  key={days}
                  onClick={() =>
                    void run(() =>
                      client.snoozeReminder(reminder.id, days, viewerZone()),
                    )
                  }
                >
                  {m.reminder_snooze_days({ days })}
                </DropdownMenuItem>
              ))}
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              variant="destructive"
              onClick={() => void run(() => client.removeReminder(reminder.id))}
            >
              <IconTrash />
              {m.reminder_delete()}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </li>
    );
  }

  const { suggestion } = item;
  return (
    <li className="flex items-center gap-3 py-2">
      <IconFlag className="size-4 shrink-0 text-amber-600" aria-hidden="true" />
      <div className="flex min-w-0 flex-1 items-center gap-2">
        <span className="truncate text-sm">{suggestionText(suggestion)}</span>
        <Badge variant="outline" className="shrink-0 font-normal">
          {m.suggest_label()}
        </Badge>
      </div>
      <Button
        size="sm"
        variant="outline"
        disabled={busy}
        onClick={() =>
          void run(async () => {
            const outcome = await client.acceptSuggestion(
              suggestion.key,
              viewerZone(),
              reminderTitle(suggestion),
            );
            if (outcome.action === 'open') {
              navigate(
                `/applications/${encodeURIComponent(outcome.application_id)}?tab=${outcome.tab}${outcome.tab === 'documents' ? '&send=1' : ''}`,
              );
            } else if (outcome.action === 'moved') {
              toast.success(m.suggest_closed({ company: suggestion.company }));
            } else {
              toast.success(m.reminder_added());
            }
          })
        }
      >
        {acceptLabel(suggestion)}
      </Button>
      <Button
        size="sm"
        variant="ghost"
        disabled={busy}
        onClick={() => void run(() => client.dismissSuggestion(suggestion.key))}
      >
        {m.suggest_dismiss()}
      </Button>
    </li>
  );
}

function Bucket({
  title,
  items,
  client,
  tone,
  onChanged,
}: {
  title: string;
  items: UpNextItem[];
  client: ApplicationClient;
  tone?: 'warning';
  onChanged: () => void;
}) {
  const [all, setAll] = useState(false);
  if (items.length === 0) return null;
  const shown = all ? items : items.slice(0, SHOWN);
  return (
    <section className="grid gap-1">
      <h3
        className={cn(
          'text-xs font-medium tracking-wide text-muted-foreground uppercase',
          tone === 'warning' && 'text-amber-700 dark:text-amber-400',
        )}
      >
        {title} ({items.length})
      </h3>
      <ul className="divide-y">
        {shown.map((item) => (
          <UpNextRow
            key={
              item.type === 'reminder'
                ? item.reminder.id
                : item.type === 'suggestion'
                  ? item.suggestion.key
                  : item.id
            }
            item={item}
            client={client}
            onChanged={onChanged}
          />
        ))}
      </ul>
      {items.length > SHOWN && (
        <Button
          variant="link"
          size="sm"
          className="justify-self-start px-0"
          onClick={() => setAll((v) => !v)}
        >
          {all
            ? m.upnext_show_less()
            : m.upnext_show_all({ count: items.length })}
        </Button>
      )}
    </section>
  );
}

/** Up next, above the board: what is overdue, today and this week. */
export function UpNextPanel({
  onAdd,
  onChanged,
}: {
  onAdd: () => void;
  /** Something was done, accepted or moved: the board may have changed too. */
  onChanged: () => void;
}) {
  const { client, data, refresh } = useUpNext();
  const [collapsed, setCollapsed] = useState(remembered);
  if (!client || !data) return null;
  const empty =
    data.overdue.length + data.today.length + data.week.length === 0;
  const changed = () => {
    refresh();
    onChanged();
  };
  const toggle = () => {
    remember(!collapsed);
    setCollapsed(!collapsed);
  };

  /* Nothing due: one quiet line, not a panel. */
  if (empty) {
    return (
      <section
        aria-labelledby="up-next-title"
        className="flex flex-wrap items-center gap-3 rounded-xl border bg-card px-4 py-2.5"
      >
        <h2 id="up-next-title" className="font-heading text-sm font-medium">
          {m.upnext_title()}
        </h2>
        <p className="flex-1 text-sm text-muted-foreground">
          {m.upnext_empty()}
        </p>
        <Button size="sm" variant="ghost" onClick={onAdd}>
          <IconPlus />
          {m.reminder_add()}
        </Button>
      </section>
    );
  }

  return (
    <section
      aria-labelledby="up-next-title"
      className="grid gap-3 rounded-xl border bg-card p-4"
    >
      <div className="flex items-center gap-2">
        <button
          type="button"
          aria-expanded={!collapsed}
          onClick={toggle}
          className="flex items-center gap-2 rounded-md text-left outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <IconChevronDown
            aria-hidden="true"
            className={cn(
              'size-4 text-muted-foreground transition-transform',
              collapsed && '-rotate-90',
            )}
          />
          <h2 id="up-next-title" className="font-heading font-medium">
            {m.upnext_title()}
          </h2>
          {(data.counts.overdue > 0 || data.counts.today > 0) && (
            <Badge variant="secondary">
              {data.counts.overdue + data.counts.today}
            </Badge>
          )}
        </button>
        <Button size="sm" variant="outline" className="ml-auto" onClick={onAdd}>
          <IconPlus />
          {m.reminder_add()}
        </Button>
      </div>
      {!collapsed &&
        (empty ? (
          <p className="text-sm text-muted-foreground">{m.upnext_empty()}</p>
        ) : (
          <div className="grid gap-4">
            <Bucket
              title={m.upnext_overdue()}
              items={data.overdue}
              client={client}
              tone="warning"
              onChanged={changed}
            />
            <Bucket
              title={m.upnext_today()}
              items={data.today}
              client={client}
              onChanged={changed}
            />
            <Bucket
              title={m.upnext_week()}
              items={data.week}
              client={client}
              onChanged={changed}
            />
          </div>
        ))}
    </section>
  );
}
