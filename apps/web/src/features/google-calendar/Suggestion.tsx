import type { CSSProperties } from 'react';
import {
  IconBrandGoogle,
  IconExternalLink,
  IconPlus,
  IconVideo,
  IconX,
} from '@tabler/icons-react';
import { zonedDateTime, type ScheduleItem } from '@resumegraph/core';
import { Button, buttonVariants } from '@/components/ui/button';
import {
  Popover,
  PopoverContent,
  PopoverTitle,
  PopoverTrigger,
} from '@/components/ui/popover';
import { cn } from '@/lib/utils';
import { activeZone, m } from '../../i18n/index.js';
import { roundWhen, timeOf } from '../interviews/rounds.js';
import { useBusy } from './useBusy.js';

type Suggestion = Extract<ScheduleItem, { type: 'suggestion' }>;

export interface SuggestionDecisions {
  add: (suggestion: Suggestion) => Promise<void>;
  dismiss: (suggestion: Suggestion) => Promise<void>;
}

/** A narrow block at least this tall has room for its actions under its text. */
const ROOMY_PX = 76;

const titleOf = (item: Suggestion) => item.title || m.gcal_untitled();

/** Add and Dismiss. `compact` keeps Dismiss to its icon, still named. */
export function SuggestionActions({
  item,
  actions,
  size = 'sm',
  compact = false,
  className,
}: {
  item: Suggestion;
  actions: SuggestionDecisions;
  size?: 'sm' | 'xs';
  compact?: boolean;
  className?: string;
}) {
  const [busy, run] = useBusy();
  const title = titleOf(item);
  return (
    <div className={cn('flex gap-1.5', className)}>
      <Button
        size={size}
        disabled={busy}
        aria-label={m.gcal_add_named({ title })}
        onClick={() => void run(() => actions.add(item))}
      >
        {/* A week's column is too narrow for the word beside Dismiss. */}
        <IconPlus className={cn(compact && '@min-[7rem]:hidden')} />
        <span className={cn(compact && '@max-[7rem]:hidden')}>
          {m.gcal_add()}
        </span>
      </Button>
      <Button
        size={compact ? 'icon-xs' : size}
        variant="outline"
        disabled={busy}
        aria-label={
          item.repeats
            ? m.gcal_dismiss_series_named({ title })
            : m.gcal_dismiss_named({ title })
        }
        onClick={() => void run(() => actions.dismiss(item))}
      >
        {compact ? <IconX /> : m.gcal_dismiss()}
      </Button>
    </div>
  );
}

/**
 * An event Google suggests, at its time. Opening it shows its details with Add
 * and Dismiss; a block with room for them offers both on itself.
 */
export function SuggestionChip({
  item,
  actions,
  face,
  className,
  style,
}: {
  item: Suggestion;
  actions: SuggestionDecisions;
  face: 'chip' | 'row' | 'block';
  className: string;
  style?: CSSProperties;
}) {
  const title = titleOf(item);
  const time = timeOf(item.starts_at);
  const details = <SuggestionDetails item={item} actions={actions} />;

  if (face === 'block') {
    const roomy = Number(style?.height) >= ROOMY_PX;
    return (
      <div
        style={style}
        className={cn(
          '@container absolute z-[1] overflow-hidden rounded-md',
          className,
        )}
      >
        <Popover>
          <PopoverTrigger
            render={
              <button
                type="button"
                className="absolute inset-0 flex cursor-pointer flex-col items-start gap-0.5 px-2 py-1.5 text-left focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none focus-visible:ring-inset @min-[14rem]:pr-24 @min-[24rem]:pr-44"
              />
            }
          >
            <span className="flex max-w-full items-center gap-1.5 text-xs font-semibold text-(--color-text)">
              <IconBrandGoogle
                className="size-3.5 shrink-0"
                aria-hidden="true"
              />
              <span className="truncate">{title}</span>
            </span>
            <span className="max-w-full truncate text-[11px] font-medium tabular-nums">
              {m.gcal_suggested()} · {time}
            </span>
          </PopoverTrigger>
          {details}
        </Popover>
        <SuggestionActions
          item={item}
          actions={actions}
          size="xs"
          className="absolute top-1/2 right-2 hidden -translate-y-1/2 @min-[24rem]:flex"
        />
        <SuggestionActions
          item={item}
          actions={actions}
          size="xs"
          compact
          className="absolute top-1/2 right-2 hidden -translate-y-1/2 @min-[14rem]:flex @min-[24rem]:hidden"
        />
        {roomy && (
          <SuggestionActions
            item={item}
            actions={actions}
            size="xs"
            compact
            className="absolute top-11 left-2 @max-[5rem]:hidden @min-[14rem]:hidden"
          />
        )}
      </div>
    );
  }

  return (
    <Popover>
      <PopoverTrigger
        render={<button type="button" className={className} style={style} />}
      >
        <IconBrandGoogle className="size-3.5 shrink-0" aria-hidden="true" />
        <span className="shrink-0 tabular-nums">{time}</span>
        <span className="truncate font-medium text-(--color-text)">
          {title}
        </span>
        {face === 'row' ? (
          <span className="shrink-0 rounded-md border border-dashed border-(--color-border-strong) px-1.5 text-xs">
            {m.gcal_suggested()}
          </span>
        ) : (
          <span className="sr-only">{m.gcal_suggested()}</span>
        )}
      </PopoverTrigger>
      {details}
    </Popover>
  );
}

function SuggestionDetails({
  item,
  actions,
}: {
  item: Suggestion;
  actions: SuggestionDecisions;
}) {
  const when = roundWhen(item);
  const dayOf = (at: string) => zonedDateTime(new Date(at), activeZone()).date;
  const ends =
    dayOf(item.starts_at) === dayOf(item.ends_at)
      ? timeOf(item.ends_at)
      : roundWhen({ ...item, starts_at: item.ends_at }).local;
  return (
    <PopoverContent align="start" className="w-80 gap-3">
      <div className="grid gap-0.5">
        <PopoverTitle className="wrap-anywhere">{titleOf(item)}</PopoverTitle>
        <p className="text-sm text-muted-foreground">
          {m.gcal_suggested_from()}
        </p>
      </div>
      <p className="text-sm">
        {when.local} – {ends}
        {when.own && (
          <span className="block text-xs text-muted-foreground">
            {when.own}
          </span>
        )}
      </p>
      {item.location && (
        <p className="text-sm wrap-anywhere text-muted-foreground">
          {item.location}
        </p>
      )}
      {item.repeats && (
        <p className="text-sm text-muted-foreground">{m.gcal_repeats()}</p>
      )}
      <SuggestionActions item={item} actions={actions} />
      {(item.meeting_url || item.url) && (
        <div className="flex flex-wrap gap-2">
          {item.meeting_url && (
            <a
              href={item.meeting_url}
              target="_blank"
              rel="noopener noreferrer"
              className={buttonVariants({ size: 'sm', variant: 'ghost' })}
            >
              <IconVideo />
              {m.round_join()}
            </a>
          )}
          {item.url && (
            <a
              href={item.url}
              target="_blank"
              rel="noopener noreferrer"
              className={buttonVariants({ size: 'sm', variant: 'ghost' })}
            >
              <IconExternalLink />
              {m.gcal_open()}
            </a>
          )}
        </div>
      )}
    </PopoverContent>
  );
}
