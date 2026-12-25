import { useCallback, useEffect, useState } from 'react';
import {
  IconCalendarPlus,
  IconCheck,
  IconDotsVertical,
  IconDownload,
  IconExternalLink,
  IconPencil,
  IconPlus,
  IconTrash,
  IconVideo,
  IconX,
} from '@tabler/icons-react';
import {
  roundEndsAt,
  type ApplicationView,
  type InterviewRoundView,
  type NewInterviewRound,
} from '@resumegraph/core';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Skeleton } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';
import type { ApplicationClient } from '../../api.js';
import { m } from '../../i18n/index.js';
import { stageLabel } from '../applications/labels.js';
import { ScheduleRoundSheet } from './ScheduleRoundSheet.js';
import {
  formatLabel,
  googleCalendarUrl,
  kindLabel,
  patchFrom,
  roundWhen,
  saveBlob,
  saveEdit,
} from './rounds.js';

export interface InterviewsTabProps {
  view: ApplicationView;
  client: ApplicationClient;
  /** Moves the application, when the owner accepts the suggestion. */
  onMove: (stage: 'interviewing') => Promise<void>;
  onFailed: (message: string) => void;
  /** Rounds changed: the log and the board's next-round chip follow. */
  onRoundsChanged?: () => void;
}

const BEFORE_INTERVIEWING = new Set(['saved', 'applied', 'screening']);

/** Ended, or for a round with no duration, started. */
const hasHappened = (round: InterviewRoundView, now: number) =>
  Date.parse(roundEndsAt(round) ?? round.starts_at) <= now;

/**
 * The application's rounds: upcoming soonest first, past most recent first. A
 * round whose time has passed asks how it went.
 */
export function InterviewsTab({
  view,
  client,
  onMove,
  onFailed,
  onRoundsChanged,
}: InterviewsTabProps) {
  const [rounds, setRounds] = useState<InterviewRoundView[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [sheet, setSheet] = useState<
    { mode: 'new' } | { mode: 'edit'; round: InterviewRoundView } | null
  >(null);
  const [suggest, setSuggest] = useState(false);

  const load = useCallback(async () => {
    try {
      setRounds(await client.listRounds(view.id));
      setFailed(false);
    } catch {
      setFailed(true);
    }
  }, [client, view.id]);

  useEffect(() => {
    void load();
  }, [load]);

  const attempt = async (work: () => Promise<unknown>) => {
    try {
      await work();
      await load();
      onRoundsChanged?.();
    } catch {
      onFailed(m.track_action_failed());
    }
  };

  const save = async (applicationId: string, round: NewInterviewRound) => {
    if (sheet?.mode === 'edit') {
      await saveEdit(client, sheet.round, patchFrom(round, sheet.round));
    } else {
      await client.scheduleRound(applicationId, round);
      if (BEFORE_INTERVIEWING.has(view.stage)) setSuggest(true);
    }
    await load();
    onRoundsChanged?.();
  };

  if (failed) {
    return (
      <div className="grid justify-items-start gap-3">
        <p className="text-sm text-muted-foreground">{m.track_load_failed()}</p>
        <Button variant="outline" size="sm" onClick={() => void load()}>
          {m.track_retry()}
        </Button>
      </div>
    );
  }
  if (!rounds) {
    return (
      <div className="grid gap-3" aria-busy="true">
        <Skeleton className="h-20 w-full" />
        <Skeleton className="h-20 w-full" />
      </div>
    );
  }

  const now = Date.now();
  const upcoming = rounds.filter(
    (r) => r.status === 'scheduled' && !hasHappened(r, now),
  );
  const past = rounds
    .filter((r) => !upcoming.includes(r))
    .sort((a, b) => b.starts_at.localeCompare(a.starts_at));

  return (
    <div className="grid gap-6">
      <div>
        <Button size="sm" onClick={() => setSheet({ mode: 'new' })}>
          <IconPlus />
          {m.round_schedule()}
        </Button>
      </div>

      {suggest && (
        <div
          role="status"
          className="flex flex-wrap items-center gap-3 rounded-xl border bg-muted/40 px-4 py-3 text-sm"
        >
          <p className="flex-1">
            {m.round_suggest_stage({ stage: stageLabel('interviewing') })}
          </p>
          <Button
            size="sm"
            onClick={() => {
              setSuggest(false);
              void onMove('interviewing').catch(() =>
                onFailed(m.track_move_failed()),
              );
            }}
          >
            {m.round_suggest_move({ stage: stageLabel('interviewing') })}
          </Button>
          <Button size="sm" variant="ghost" onClick={() => setSuggest(false)}>
            {m.round_suggest_dismiss()}
          </Button>
        </div>
      )}

      {rounds.length === 0 && (
        <p className="text-sm text-muted-foreground">{m.round_empty()}</p>
      )}

      {upcoming.length > 0 && (
        <Section title={m.round_upcoming()}>
          {upcoming.map((round) => (
            <RoundCard
              key={round.id}
              round={round}
              view={view}
              client={client}
              now={now}
              onEdit={() => setSheet({ mode: 'edit', round })}
              onAttempt={attempt}
            />
          ))}
        </Section>
      )}
      {past.length > 0 && (
        <Section title={m.round_past()}>
          {past.map((round) => (
            <RoundCard
              key={round.id}
              round={round}
              view={view}
              client={client}
              now={now}
              onEdit={() => setSheet({ mode: 'edit', round })}
              onAttempt={attempt}
            />
          ))}
        </Section>
      )}

      <ScheduleRoundSheet
        open={sheet !== null}
        applications={[
          { id: view.id, title: view.title, company: view.company },
        ]}
        editing={sheet?.mode === 'edit' ? sheet.round : undefined}
        onClose={() => setSheet(null)}
        onSubmit={save}
      />
    </div>
  );
}

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="grid gap-2">
      <h3 className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
        {title}
      </h3>
      {children}
    </section>
  );
}

function RoundCard({
  round,
  view,
  client,
  now,
  onEdit,
  onAttempt,
}: {
  round: InterviewRoundView;
  view: ApplicationView;
  client: ApplicationClient;
  now: number;
  onEdit: () => void;
  onAttempt: (work: () => Promise<unknown>) => Promise<void>;
}) {
  const [reflection, setReflection] = useState('');
  const when = roundWhen(round);
  const happened = hasHappened(round, now);
  const asking = round.status === 'scheduled' && happened;
  const cancelled = round.status === 'cancelled';
  const appUrl = `${window.location.origin}/applications/${encodeURIComponent(view.id)}?tab=interviews`;
  const update = (patch: Parameters<ApplicationClient['updateRound']>[2]) =>
    onAttempt(() => client.updateRound(round.id, round.version, patch));

  return (
    <article className="grid gap-3 rounded-xl border p-4">
      <div className="flex items-start gap-3">
        <div className="grid min-w-0 flex-1 gap-0.5">
          <p
            className={cn(
              'text-sm font-medium',
              cancelled && 'text-muted-foreground line-through',
            )}
          >
            {round.title ?? kindLabel(round.kind)}
          </p>
          <p className="text-sm">
            <time dateTime={round.starts_at}>{when.local}</time>
            {when.own && (
              <span className="text-muted-foreground"> · {when.own}</span>
            )}
          </p>
          <p className="text-xs text-muted-foreground">
            {[
              round.title && kindLabel(round.kind),
              round.format && formatLabel(round.format),
              round.duration_minutes &&
                m.round_minutes({ minutes: round.duration_minutes }),
              round.location,
            ]
              .filter(Boolean)
              .join(' · ')}
          </p>
        </div>
        {round.status === 'completed' && (
          <Badge variant="secondary" className="gap-1">
            <IconCheck aria-hidden="true" />
            {m.round_status_completed()}
          </Badge>
        )}
        {cancelled && (
          <Badge variant="outline">{m.round_status_cancelled()}</Badge>
        )}
        {round.meeting_url && !happened && !cancelled && (
          <a
            href={round.meeting_url}
            target="_blank"
            rel="noopener noreferrer"
            className={buttonVariants({ size: 'sm' })}
          >
            <IconVideo />
            {m.round_join()}
          </a>
        )}
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={m.round_actions({
                  title: round.title ?? kindLabel(round.kind),
                })}
              />
            }
          >
            <IconDotsVertical />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={onEdit}>
              <IconPencil />
              {m.track_edit()}
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() =>
                void client
                  .roundCalendarFile(round.id)
                  .then((blob) => saveBlob(blob, 'interview.ics'))
              }
            >
              <IconDownload />
              {m.round_download_ics()}
            </DropdownMenuItem>
            <DropdownMenuItem
              render={(props) => (
                <a
                  {...props}
                  href={
                    round.google?.url ?? googleCalendarUrl(round, view, appUrl)
                  }
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {props.children}
                </a>
              )}
            >
              <IconCalendarPlus />
              {round.google?.url ? m.gcal_open() : m.round_google()}
              <IconExternalLink className="ml-auto" />
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            {round.status === 'scheduled' && (
              <DropdownMenuItem
                onClick={() => void update({ status: 'cancelled' })}
              >
                <IconX />
                {m.round_cancel()}
              </DropdownMenuItem>
            )}
            <DropdownMenuItem
              variant="destructive"
              onClick={() => void onAttempt(() => client.removeRound(round.id))}
            >
              <IconTrash />
              {m.round_delete()}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {round.prep_notes && (
        <details className="group text-sm">
          <summary className="cursor-pointer text-muted-foreground select-none">
            {m.round_prep_notes()}
          </summary>
          <p className="mt-2 whitespace-pre-wrap">{round.prep_notes}</p>
        </details>
      )}

      {asking && (
        <div className="grid gap-2 rounded-lg bg-muted/50 p-3">
          <p className="text-sm font-medium">{m.round_how_did_it_go()}</p>
          <Textarea
            rows={3}
            value={reflection}
            maxLength={10_000}
            aria-label={m.round_reflection()}
            placeholder={m.round_reflection_placeholder()}
            onChange={(e) => setReflection(e.target.value)}
          />
          <div className="flex flex-wrap justify-end gap-2">
            <Button
              size="sm"
              variant="ghost"
              onClick={() => void update({ status: 'cancelled' })}
            >
              {m.round_did_not_happen()}
            </Button>
            <Button
              size="sm"
              onClick={() =>
                void update({
                  status: 'completed',
                  ...(reflection.trim() && { reflection: reflection.trim() }),
                })
              }
            >
              <IconCheck />
              {m.round_mark_completed()}
            </Button>
          </div>
        </div>
      )}

      {round.status === 'completed' && (
        <>
          {round.reflection && (
            <details className="text-sm">
              <summary className="cursor-pointer text-muted-foreground select-none">
                {m.round_how_it_went()}
              </summary>
              <p className="mt-2 whitespace-pre-wrap">{round.reflection}</p>
            </details>
          )}
          <label className="flex items-center gap-2 text-sm">
            <Switch
              checked={Boolean(round.thank_you_sent_at)}
              onCheckedChange={(on) =>
                void update({
                  thank_you_sent_at: on ? new Date().toISOString() : null,
                })
              }
            />
            {m.round_thank_you()}
          </label>
        </>
      )}
    </article>
  );
}
