import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  allowanceLow,
  allowanceReturnsOn,
  planDetails,
  planRenews,
  type UsageView,
} from '@resumegraph/core';
import { Button } from '@/components/ui/button';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { cn } from '@/lib/utils';
import { RAIL_FADE } from './shellStyles.js';
import { formatDate, formatDay, m } from '../i18n/index.js';
import { unlimitedList } from '../i18n/core-text.js';

export interface PlanChipProps {
  usage: UsageView | null;
  collapsed?: boolean;
}

type Tone = 'low' | 'out' | undefined;

const toneStroke: Record<NonNullable<Tone> | 'ok', string> = {
  ok: 'stroke-primary',
  low: 'stroke-amber-500',
  out: 'stroke-destructive',
};

/** How much of the allowance is left, as a ring that fits a collapsed rail:
    full when nothing is spent, so it never reads as an empty checkbox. */
function UsageRing({ pct, tone }: { pct: number; tone?: Tone }) {
  const r = 8;
  const c = 2 * Math.PI * r;
  return (
    <svg
      className="size-6 shrink-0 -rotate-90"
      width="24"
      height="24"
      viewBox="0 0 22 22"
      aria-hidden="true"
    >
      <circle
        className="fill-none stroke-sidebar-border"
        strokeWidth="2.5"
        cx="11"
        cy="11"
        r={r}
      />
      <circle
        className={cn(
          'fill-none transition-[stroke-dashoffset]',
          toneStroke[tone ?? 'ok'],
        )}
        strokeWidth="2.5"
        strokeLinecap="round"
        cx="11"
        cy="11"
        r={r}
        strokeDasharray={c}
        strokeDashoffset={c * (1 - pct / 100)}
      />
    </svg>
  );
}

/**
 * The plan as one quiet line — what is left, and Upgrade one click away — that
 * opens the details. Collapsed, it is the ring alone and still opens them.
 */
export function PlanChip({ usage, collapsed = false }: PlanChipProps) {
  const [open, setOpen] = useState(false);

  /* Nothing until the plan is known: an empty ring read as broken. */
  if (!usage) return null;

  const used = Math.max(0, usage.limit - usage.remaining);
  const pct =
    usage.limit > 0
      ? Math.max(0, 100 - Math.min(100, (used / usage.limit) * 100))
      : 0;
  const out = usage.remaining <= 0;
  const low = allowanceLow(usage);
  /* A spent allowance with bought resumes behind it is not "out". */
  const spendable = out && usage.credits > 0;
  const tone: Tone = spendable
    ? undefined
    : out
      ? 'out'
      : low
        ? 'low'
        : undefined;
  const summary = spendable
    ? m.plan_bought_left({ count: usage.credits })
    : m.plan_left_of({ remaining: usage.remaining, limit: usage.limit });
  const credits = usage.credits;
  const returnsOn = allowanceReturnsOn(usage);
  const returnDay =
    returnsOn && formatDay(returnsOn, { month: 'long', day: 'numeric' });
  /* A cancelled plan's resumes do not come back; the day that matters is its end. */
  const endsAt =
    usage.renews === false ? usage.subscription?.current_period_end : undefined;
  const unlimited = usage.allowance_ended ? null : unlimitedList(usage.plan);
  const shownCount = spendable ? credits : Math.max(0, usage.remaining);
  const name = planDetails(usage.plan).name;
  const sentence = m.plan_left_sentence({
    remaining: usage.remaining,
    limit: usage.limit,
  });

  return (
    <div className="flex items-center gap-1 rounded-(--radius-md) bg-(--color-surface) p-1 shadow-[0_1px_2px_oklch(0.3_0.02_256/0.06)] transition-colors duration-(--dur-base) ease-(--ease-out) group-data-[collapsible=icon]:bg-transparent group-data-[collapsible=icon]:p-0 group-data-[collapsible=icon]:shadow-none">
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger
          render={
            <button
              type="button"
              aria-label={m.plan_summary_label({ plan: name, sentence })}
              className="flex h-11 min-w-0 flex-1 items-center gap-3 rounded-(--radius-md) px-0.5 text-left outline-none transition-colors duration-(--dur-fast) hover:bg-(--color-surface-2) group-data-[collapsible=icon]:h-12 group-data-[collapsible=icon]:px-1.5 focus-visible:ring-2 focus-visible:ring-(--color-focus-ring)"
            />
          }
        >
          {/* The count sits inside the ring, so a full ring reads as "2 left"
              rather than as an empty checkbox. */}
          <span className="relative grid size-8 shrink-0 place-items-center">
            <UsageRing pct={pct} tone={tone} />
            <span
              aria-hidden="true"
              className={cn(
                'absolute inset-0 grid place-items-center text-[0.625rem] font-semibold text-(--color-text) tabular-nums',
                /* Three digits have to fit inside the ring too. */
                shownCount > 99 && 'text-[0.5rem] tracking-tighter',
              )}
            >
              {shownCount}
            </span>
          </span>
          <span className={cn('grid min-w-0 leading-tight', RAIL_FADE)}>
            <strong className="truncate text-sm font-medium">{name}</strong>
            <span
              className={cn(
                'truncate text-xs text-muted-foreground',
                out && !spendable && 'text-destructive',
              )}
            >
              {summary}
            </span>
          </span>
        </PopoverTrigger>
        <PopoverContent
          side={collapsed ? 'right' : 'top'}
          align="start"
          aria-label={m.plan_your_plan()}
          className="w-72 gap-3"
        >
          <p className="flex items-baseline justify-between gap-2 text-sm">
            <span className="font-medium">{m.plan_name({ plan: name })}</span>
            <span
              className={cn(
                'text-muted-foreground',
                out && 'font-medium text-destructive',
              )}
            >
              {m.plan_left_of({
                remaining: usage.remaining,
                limit: usage.limit,
              })}
            </span>
          </p>
          <div
            className="h-2 overflow-hidden rounded-full bg-muted"
            role="meter"
            aria-valuenow={used}
            aria-valuemin={0}
            aria-valuemax={usage.limit}
            aria-label={sentence}
          >
            <span
              className={cn(
                'block h-full rounded-full bg-primary transition-[width]',
                tone === 'low' && 'bg-amber-500',
                tone === 'out' && 'bg-destructive',
              )}
              style={{ width: `${pct}%` }}
            />
          </div>
          {credits > 0 && (
            <p className="text-sm">
              <strong className="font-semibold">{credits}</strong>{' '}
              {m.plan_bought_ready({ count: credits })}
            </p>
          )}
          <p className="text-sm text-muted-foreground">
            {out
              ? credits > 0
                ? m.plan_bought_used_next()
                : !planRenews(usage.plan)
                  ? m.plan_free_get_more()
                  : usage.renews === false
                    ? m.plan_cancelled_no_renew()
                    : returnDay
                      ? m.plan_returns_on({ date: returnDay })
                      : m.plan_returns_next_month()
              : !planRenews(usage.plan)
                ? m.plan_free_keep()
                : usage.renews === false
                  ? m.plan_cancelled_keep()
                  : returnDay
                    ? m.plan_resets_on({ date: returnDay })
                    : m.plan_refresh_monthly()}
            {endsAt && ` ${m.plan_ends_on({ date: formatDate(endsAt) })}`}
          </p>
          {unlimited && (
            <p className="text-sm text-muted-foreground">
              {m.plan_unlimited_list({ list: unlimited })}
            </p>
          )}
          <Button
            size="sm"
            className="w-full"
            render={<Link to="/upgrade" onClick={() => setOpen(false)} />}
          >
            {out ? m.plan_get_more() : m.plan_see_plans()}
          </Button>
        </PopoverContent>
      </Popover>
      {/* Straight to the plans, on a page of its own: always one click away. */}
      <Button
        size="sm"
        variant="ghost"
        className={cn(
          'shrink-0',
          /*
           * A quiet blue tint, never solid: Tailor to a job is the rail's one
           * solid button. A low allowance already shows in the ring's colour.
           */
          'bg-[color-mix(in_oklab,var(--color-brand)_14%,transparent)] text-(--color-accent-ink) shadow-none hover:bg-[color-mix(in_oklab,var(--color-brand)_24%,transparent)] hover:text-(--color-accent-ink)',
          RAIL_FADE,
        )}
        render={<Link to="/upgrade" />}
      >
        {m.plan_upgrade()}
      </Button>
    </div>
  );
}
