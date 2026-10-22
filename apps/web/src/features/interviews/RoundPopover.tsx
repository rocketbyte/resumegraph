import type { ReactElement, ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import {
  IconCalendarPlus,
  IconDownload,
  IconExternalLink,
  IconVideo,
} from '@tabler/icons-react';
import type { ScheduleItem } from '@resumegraph/core';
import { Button, buttonVariants } from '@/components/ui/button';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import type { ApplicationClient } from '../../api.js';
import { m } from '../../i18n/index.js';
import { formatLabel, kindLabel, roundWhen, saveBlob } from './rounds.js';

export type ScheduledRound = Extract<ScheduleItem, { type: 'interview' }>;

/**
 * A round, opened from wherever it is shown — a card's next round, the
 * calendar, the "Up next" list: what it is and when, and what can be done from
 * here. Joining is the first action when the round has a meeting link, since
 * that is what someone opening a round minutes before it starts came for.
 */
export function RoundPopover({
  round,
  client,
  render,
  children,
  align = 'start',
}: {
  round: ScheduledRound;
  /** Offers the calendar file when given. */
  client?: ApplicationClient;
  /** The trigger element; `children` are its content. */
  render: ReactElement;
  children: ReactNode;
  align?: 'start' | 'center' | 'end';
}) {
  const cancelled = round.status === 'cancelled';
  const name = round.round_title ?? kindLabel(round.kind);
  const when = roundWhen(round);
  const application = `/applications/${encodeURIComponent(round.application_id)}`;

  return (
    <Popover>
      <PopoverTrigger render={render}>{children}</PopoverTrigger>
      <PopoverContent align={align} className="w-80 gap-3">
        <div className="grid gap-0.5">
          <p className="font-medium">
            {name}
            {cancelled && ` · ${m.round_status_cancelled()}`}
          </p>
          <p className="text-sm text-muted-foreground">
            {round.title} — {round.company}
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
        {round.format && (
          <p className="text-sm text-muted-foreground">
            {formatLabel(round.format)}
          </p>
        )}
        <div className="flex flex-wrap gap-2">
          {round.meeting_url && !cancelled && (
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
          <Link
            to={application}
            className={buttonVariants({ size: 'sm', variant: 'outline' })}
          >
            <IconExternalLink />
            {m.track_open_application()}
          </Link>
          {client && (
            <Button
              size="sm"
              variant="outline"
              onClick={() =>
                void client
                  .roundCalendarFile(round.id)
                  .then((blob) => saveBlob(blob, 'interview.ics'))
                  .catch(() => toast.error(m.track_action_failed()))
              }
            >
              <IconDownload />
              {m.round_download_ics()}
            </Button>
          )}
          <Link
            to={`${application}?tab=interviews`}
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
