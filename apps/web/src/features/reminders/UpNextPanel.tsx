import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import {
  IconBell,
  IconCheck,
  IconCircleCheck,
  IconClock,
  IconDotsVertical,
  IconFlag,
  IconPlus,
  IconTrash,
  IconVideo,
} from '@tabler/icons-react';
import type { ReminderView, Suggestion, UpNextItem } from '@resumegraph/core';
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
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { cn } from '@/lib/utils';
import type { ApplicationClient } from '../../api.js';
import { formatDate, m } from '../../i18n/index.js';
import { kindLabel, timeOf, viewerZone } from '../interviews/rounds.js';
import { useUpNext } from './upNext.js';

const SHOWN = 5;
const HINTED_KEY = 'cvgs.up-next.hinted';
const HINT_MS = 6000;

/** The hint shows once per visit, not on every return to the board. */
function hinted(): boolean {
  try {
    return sessionStorage.getItem(HINTED_KEY) === '1';
  } catch {
    return false;
  }
}

function markHinted() {
  try {
    sessionStorage.setItem(HINTED_KEY, '1');
  } catch {
    /* Shown again next time, which is harmless. */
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
        <span className="shrink-0 text-xs text-muted-foreground">
          {m.suggest_label()}
        </span>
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

/**
 * Up next, in the Applications header: a bell, marked while anything is coming
 * up, that opens the overdue, today and this-week items as a card. The first
 * time a visit finds something, a hint under the bell says so.
 */
export function UpNextBell({
  onAdd,
  onChanged,
}: {
  onAdd: () => void;
  /** Something was done, accepted or moved: the board may have changed too. */
  onChanged: () => void;
}) {
  const { client, data, refresh } = useUpNext();
  const [open, setOpen] = useState(false);
  const [hint, setHint] = useState(false);
  const total = data
    ? data.overdue.length + data.today.length + data.week.length
    : 0;

  useEffect(() => {
    if (total === 0 || hinted()) return;
    markHinted();
    setHint(true);
  }, [total]);

  useEffect(() => {
    if (!hint) return;
    const timer = setTimeout(() => setHint(false), HINT_MS);
    return () => clearTimeout(timer);
  }, [hint]);

  if (!client || !data) return null;
  const overdue = data.overdue.length > 0;
  const changed = () => {
    refresh();
    onChanged();
  };
  const choose = (next: boolean) => {
    setHint(false);
    setOpen(next);
  };

  return (
    <div className="relative">
      <Popover open={open} onOpenChange={choose}>
        <PopoverTrigger
          render={
            <Button
              variant="outline"
              size="icon-lg"
              className="relative rounded-[12px] text-(--color-text-muted)"
              aria-label={
                total > 0 ? m.upnext_bell({ count: total }) : m.upnext_title()
              }
            />
          }
        >
          <IconBell />
          {total > 0 && (
            <span
              className="absolute -top-0.5 -right-0.5 flex size-2.5"
              aria-hidden="true"
            >
              <span
                className={cn(
                  'absolute inline-flex size-full rounded-full opacity-60 motion-safe:animate-ping',
                  overdue ? 'bg-amber-500' : 'bg-primary',
                )}
              />
              <span
                className={cn(
                  'relative inline-flex size-2.5 rounded-full ring-2 ring-card',
                  overdue ? 'bg-amber-500' : 'bg-primary',
                )}
              />
            </span>
          )}
        </PopoverTrigger>
        <PopoverContent
          align="end"
          sideOffset={8}
          className="w-[26rem] max-w-[calc(100vw-2rem)] gap-0 overflow-hidden rounded-(--radius-xl) p-0"
        >
          <div className="flex items-center gap-3 border-b px-4 py-3">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-(--color-accent-surface) text-primary">
              <IconBell className="size-5" aria-hidden="true" />
            </span>
            <h2 className="flex-1 font-heading text-base font-semibold">
              {m.upnext_title()}
            </h2>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                choose(false);
                onAdd();
              }}
            >
              <IconPlus />
              {m.reminder_add()}
            </Button>
          </div>
          {total === 0 ? (
            <div className="grid justify-items-center gap-2 px-4 py-8 text-center">
              <IconCircleCheck
                className="size-8 text-(--color-success)"
                aria-hidden="true"
              />
              <p className="text-sm text-muted-foreground">
                {m.upnext_empty()}
              </p>
            </div>
          ) : (
            <div className="grid max-h-[min(28rem,70vh)] gap-4 overflow-y-auto px-4 py-3">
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
          )}
        </PopoverContent>
      </Popover>
      {hint && (
        <button
          type="button"
          aria-hidden="true"
          tabIndex={-1}
          onClick={() => choose(true)}
          className="absolute top-full right-0 z-20 mt-2.5 w-max max-w-56 cursor-pointer rounded-lg bg-foreground px-3 py-1.5 text-xs font-medium text-background shadow-md duration-300 animate-in fade-in-0 slide-in-from-top-1 before:absolute before:-top-1 before:right-3.5 before:size-2 before:rotate-45 before:bg-foreground"
        >
          {m.upnext_hint({ count: total })}
        </button>
      )}
    </div>
  );
}
