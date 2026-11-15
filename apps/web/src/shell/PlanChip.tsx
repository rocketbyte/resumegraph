import { useState } from 'react';
import { Link } from 'react-router-dom';
import { planDetails, planRenews, type UsageView } from '@resumegraph/core';
import { Button } from '@/components/ui/button';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { cn } from '@/lib/utils';
import { RAIL_FADE } from './shellStyles.js';
import { m } from '../i18n/index.js';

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

/** How much of the allowance is spent, as a ring that fits a collapsed rail. */
function UsageRing({ pct, tone }: { pct: number; tone?: Tone }) {
  const r = 8;
  const c = 2 * Math.PI * r;
  return (
    <svg
      className="size-5.5 shrink-0 -rotate-90"
      width="22"
      height="22"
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

  if (!usage) {
    return (
      <div
        className="flex h-10 items-center gap-2 rounded-md px-2.5 text-sm text-muted-foreground"
        aria-hidden="true"
      >
        <UsageRing pct={0} />
        <span className={RAIL_FADE}>{m.plan_label()}</span>
      </div>
    );
  }

  const used = Math.max(0, usage.limit - usage.remaining);
  const pct = usage.limit > 0 ? Math.min(100, (used / usage.limit) * 100) : 0;
  /* The ring is what is LEFT: full with every one to spend. Drawn as what was
     used, an untouched allowance looked like an empty one. */
  const left =
    usage.limit > 0
      ? Math.max(0, Math.min(100, (usage.remaining / usage.limit) * 100))
      : 0;
  const out = usage.remaining <= 0;
  const low = usage.remaining <= 1;
  /* A spent allowance with bought resumes behind it is not "out". */
  const spendable = out && usage.credits > 0;
  /* Upgrade is the filled primary only when it is the way forward; otherwise an accent tint. */
  const urgent = low && !spendable;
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
  const name = planDetails(usage.plan).name;
  const sentence = m.plan_left_sentence({
    remaining: usage.remaining,
    limit: usage.limit,
  });

  return (
    <div className="relative p-1.5">
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger
          render={
            <button
              type="button"
              aria-label={m.plan_summary_label({ plan: name, sentence })}
              className="flex w-full min-w-0 flex-col gap-1.5 rounded-md px-1.5 py-1.5 text-left outline-none hover:bg-sidebar-accent focus-visible:ring-2 focus-visible:ring-sidebar-ring group-data-[collapsible=icon]:items-center group-data-[collapsible=icon]:px-0"
            />
          }
        >
          {/* Collapsed, the ring alone says how much is left. */}
          <span className="hidden group-data-[collapsible=icon]:block">
            <UsageRing pct={spendable ? 100 : left} tone={tone} />
          </span>
          <span
            className={cn(
              'flex w-full min-w-0 flex-col gap-1.5 group-data-[collapsible=icon]:hidden',
              RAIL_FADE,
            )}
          >
            <span className="flex items-baseline gap-1.5 pe-16 text-sm">
              <strong className="font-semibold">{name}</strong>
              <span
                className={cn(
                  'truncate text-xs text-muted-foreground',
                  out && !spendable && 'text-destructive',
                )}
              >
                {summary}
              </span>
            </span>
            {/* What is left, as a bar: full with every one to spend. */}
            <span
              className="block h-1 overflow-hidden rounded-full bg-(--color-border)"
              aria-hidden="true"
            >
              <span
                className={cn(
                  'block h-full rounded-full bg-primary transition-[width]',
                  tone === 'low' && 'bg-amber-500',
                  tone === 'out' && 'bg-destructive',
                )}
                style={{ width: `${spendable ? 100 : left}%` }}
              />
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
                : planRenews(usage.plan)
                  ? m.plan_returns_next_month()
                  : m.plan_free_get_more()
              : planRenews(usage.plan)
                ? m.plan_refresh_monthly()
                : m.plan_free_keep()}
          </p>
          <Button
            size="sm"
            className="w-full"
            render={<Link to="/upgrade" onClick={() => setOpen(false)} />}
          >
            {out ? m.plan_get_more() : m.plan_see_plans()}
          </Button>
        </PopoverContent>
      </Popover>
      {/* Straight to the plans, on a page of its own: always one click away.
          A link in the plan's line rather than a second button beside it. */}
      <Link
        to="/upgrade"
        className={cn(
          'absolute end-3 top-3 text-xs font-semibold no-underline',
          urgent
            ? 'text-destructive hover:text-destructive'
            : 'text-(--color-accent-ink) hover:text-(--color-accent)',
          'group-data-[collapsible=icon]:hidden',
          RAIL_FADE,
        )}
      >
        {m.plan_upgrade()}
      </Link>
    </div>
  );
}
