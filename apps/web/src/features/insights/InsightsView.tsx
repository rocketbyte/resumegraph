import { useEffect, useState, type ReactNode } from 'react';
import { IconTarget } from '@tabler/icons-react';
import type { Insights, InsightsPeriod, Rate } from '@resumegraph/core';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { track } from '../../analytics.js';
import type { ApplicationClient } from '../../api.js';
import {
  formatCurrency,
  formatDate,
  formatNumber,
  m,
} from '../../i18n/index.js';
import {
  periodLabel,
  sourceLabel,
  stageLabel,
} from '../applications/labels.js';
import { viewerZone, weekStart } from '../interviews/rounds.js';

export interface InsightsViewProps {
  client: ApplicationClient;
  period: InsightsPeriod;
  onPeriod: (period: InsightsPeriod) => void;
  /** Saves the weekly goal on the profile; null clears it. */
  onSetGoal: (goal: number | null) => Promise<void>;
}

const percent = (value: number) =>
  formatNumber(value, { style: 'percent', maximumFractionDigits: 0 });

/** "39%" from five cases on; "2 of 3" below — never a percentage of a handful. */
export function rateText(rate: Rate): string {
  return rate.rate === undefined
    ? m.insights_n_of({ n: rate.n, of: rate.of })
    : m.insights_n_of_rate({
        n: rate.n,
        of: rate.of,
        rate: percent(rate.rate),
      });
}

/** A chart card with a "View as table" toggle holding the same figures. */
function ChartCard({
  title,
  aside,
  chart,
  table,
}: {
  title: string;
  aside?: ReactNode;
  chart: ReactNode;
  table: ReactNode;
}) {
  const [asTable, setAsTable] = useState(false);
  return (
    <section className="grid content-start gap-3 rounded-xl border bg-card p-4">
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="font-heading text-sm font-medium">{title}</h3>
        {aside}
        <Button
          variant="link"
          size="sm"
          className="ml-auto h-auto px-0"
          aria-pressed={asTable}
          onClick={() => setAsTable((v) => !v)}
        >
          {asTable ? m.insights_view_chart() : m.insights_view_table()}
        </Button>
      </div>
      {asTable ? table : chart}
    </section>
  );
}

function FunnelTable({ data }: { data: Insights }) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>{m.track_col_stage()}</TableHead>
          <TableHead className="text-right">{m.insights_reached()}</TableHead>
          <TableHead className="text-right">
            {m.insights_from_previous()}
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {data.funnel.map((row, i) => (
          <TableRow key={row.stage}>
            <TableCell>{stageLabel(row.stage)}</TableCell>
            <TableCell className="text-right tabular-nums">
              {row.reached}
            </TableCell>
            <TableCell className="text-right tabular-nums">
              {i === 0 ? '—' : rateText(row)}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

/** Horizontal bars from one baseline, the count at the tip, the step's rate beside it. */
function FunnelBars({ data }: { data: Insights }) {
  const max = Math.max(1, data.funnel[0]?.reached ?? 1);
  return (
    <ul className="grid gap-2">
      {data.funnel.map((row, i) => (
        <li
          key={row.stage}
          className="grid grid-cols-[6.5rem_1fr_5.5rem] items-center gap-3 text-sm"
        >
          <span className="text-muted-foreground">{stageLabel(row.stage)}</span>
          <span className="relative h-5" aria-hidden="true">
            {row.reached > 0 && (
              <span
                title={`${stageLabel(row.stage)}: ${row.reached}`}
                className="absolute inset-y-0 left-0 rounded-r-[4px] bg-[var(--series-1)]"
                style={{ width: `${(row.reached / max) * 100}%` }}
              />
            )}
          </span>
          <span className="text-right tabular-nums">
            <span className="font-medium">{row.reached}</span>
            {i > 0 && (
              <span className="ml-2 text-xs text-muted-foreground">
                {row.rate === undefined
                  ? m.insights_n_of({ n: row.n, of: row.of })
                  : percent(row.rate)}
              </span>
            )}
          </span>
        </li>
      ))}
    </ul>
  );
}

function Weekly({
  data,
  onSetGoal,
}: {
  data: Insights;
  onSetGoal: (goal: number | null) => Promise<void>;
}) {
  const weeks = data.weekly;
  const thisWeek = weeks.at(-1)?.applied ?? 0;
  const max = Math.max(1, data.goal ?? 0, ...weeks.map((w) => w.applied));
  return (
    <ChartCard
      title={m.insights_weekly()}
      aside={
        <span className="text-sm text-muted-foreground">
          {data.goal
            ? m.insights_this_week_goal({ n: thisWeek, goal: data.goal })
            : m.insights_this_week({ n: thisWeek })}
        </span>
      }
      chart={
        <div className="grid gap-2">
          <div
            role="img"
            aria-label={m.insights_weekly_label()}
            className="relative grid h-28 grid-cols-12 items-end gap-0.5 border-b"
          >
            {data.goal && (
              <div
                className="pointer-events-none absolute inset-x-0 border-t border-muted-foreground/60"
                style={{ bottom: `${(data.goal / max) * 100}%` }}
              >
                <span className="absolute -top-4 left-0 bg-card pr-1 text-[10px] text-muted-foreground">
                  {m.insights_goal_line({ goal: data.goal })}
                </span>
              </div>
            )}
            {weeks.map((w, i) => (
              <div
                key={w.week_start}
                className="flex h-full items-end justify-center"
                title={`${formatDate(`${w.week_start}T12:00:00`, { day: 'numeric', month: 'short' })}: ${w.applied}`}
              >
                {w.applied > 0 && (
                  <span
                    className={
                      i === weeks.length - 1
                        ? 'w-full max-w-4 rounded-t-[4px] bg-[var(--series-1)]'
                        : 'w-full max-w-4 rounded-t-[4px] bg-[var(--series-1)] opacity-55'
                    }
                    style={{ height: `${(w.applied / max) * 100}%` }}
                  />
                )}
              </div>
            ))}
          </div>
          <div className="flex justify-between text-[11px] text-muted-foreground">
            <span>
              {formatDate(`${weeks[0]?.week_start}T12:00:00`, {
                day: 'numeric',
                month: 'short',
              })}
            </span>
            <span>{m.insights_this_week_short()}</span>
          </div>
          <GoalControl goal={data.goal} onSetGoal={onSetGoal} />
        </div>
      }
      table={
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{m.insights_week_of()}</TableHead>
              <TableHead className="text-right">
                {m.insights_applied()}
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {weeks.map((w) => (
              <TableRow key={w.week_start}>
                <TableCell>
                  {formatDate(`${w.week_start}T12:00:00`, {
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric',
                  })}
                </TableCell>
                <TableCell className="text-right tabular-nums">
                  {w.applied}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      }
    />
  );
}

function GoalControl({
  goal,
  onSetGoal,
}: {
  goal?: number;
  onSetGoal: (goal: number | null) => Promise<void>;
}) {
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState(String(goal ?? 5));
  const [busy, setBusy] = useState(false);
  const save = async (next: number | null) => {
    setBusy(true);
    try {
      await onSetGoal(next);
      setOpen(false);
    } finally {
      setBusy(false);
    }
  };
  const n = Number(value);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <Button variant="outline" size="sm" className="justify-self-start" />
        }
      >
        <IconTarget />
        {goal ? m.insights_change_goal() : m.insights_set_goal()}
      </PopoverTrigger>
      <PopoverContent align="start" className="w-64 gap-3">
        <label className="grid gap-1.5 text-sm">
          {m.insights_goal_prompt()}
          <Input
            type="number"
            min={1}
            max={100}
            inputMode="numeric"
            value={value}
            onChange={(e) => setValue(e.target.value)}
          />
        </label>
        <div className="flex justify-end gap-2">
          {goal && (
            <Button
              size="sm"
              variant="ghost"
              disabled={busy}
              onClick={() => void save(null)}
            >
              {m.insights_clear_goal()}
            </Button>
          )}
          <Button
            size="sm"
            disabled={busy || !Number.isInteger(n) || n < 1 || n > 100}
            onClick={() => void save(n)}
          >
            {m.track_form_save()}
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}

function Tailored({ data }: { data: Insights }) {
  const t = data.tailored;
  return (
    <section className="grid content-start gap-3 rounded-xl border bg-card p-4">
      <h3 className="font-heading text-sm font-medium">
        {m.insights_tailored()}
      </h3>
      {t.ready ? (
        <>
          <dl className="grid gap-2 text-sm">
            <div className="flex justify-between gap-3">
              <dt className="text-muted-foreground">
                {m.insights_tailored_yes()}
              </dt>
              <dd className="tabular-nums">
                {m.insights_answered({ rate: rateText(t.tailored) })}
              </dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-muted-foreground">
                {m.insights_tailored_no()}
              </dt>
              <dd className="tabular-nums">
                {m.insights_answered({ rate: rateText(t.not_tailored) })}
              </dd>
            </div>
          </dl>
          <p className="text-xs text-muted-foreground">
            {m.insights_tailored_note()}
          </p>
        </>
      ) : (
        <p className="text-sm text-muted-foreground">
          {m.insights_tailored_wait({
            tailored: t.tailored_count,
            plain: t.not_tailored_count,
          })}
        </p>
      )}
    </section>
  );
}

function BySource({ data }: { data: Insights }) {
  return (
    <section className="grid content-start gap-3 rounded-xl border bg-card p-4">
      <h3 className="font-heading text-sm font-medium">
        {m.insights_by_source()}
      </h3>
      {data.by_source.length === 0 ? (
        <p className="text-sm text-muted-foreground">{m.insights_none()}</p>
      ) : (
        <Table>
          <TableBody>
            {data.by_source.map((row) => (
              <TableRow key={row.source}>
                <TableCell>
                  {row.source === 'unknown'
                    ? m.insights_source_unknown()
                    : sourceLabel(row.source)}
                </TableCell>
                <TableCell className="text-right tabular-nums">
                  {rateText(row)}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </section>
  );
}

/** One strip per currency and period: posted range, the ask and the offer, on one scale. */
function Salary({ group }: { group: Insights['salary'][number] }) {
  const values = group.points.flatMap((p) =>
    [p.posted_min, p.posted_max, p.asked, p.offer_base].filter(
      (v): v is number => v !== undefined,
    ),
  );
  const lo = Math.min(...values);
  const hi = Math.max(...values);
  const pad = (hi - lo) * 0.08 || hi * 0.1 || 1;
  const min = Math.max(0, lo - pad);
  const max = hi + pad;
  const x = (v: number) => ((v - min) / (max - min)) * 100;
  const money = (v: number) =>
    formatCurrency(v, group.currency, {
      notation: 'compact',
      maximumFractionDigits: 1,
    });
  const title = m.insights_salary({
    currency: group.currency,
    period: periodLabel(group.period),
  });
  return (
    <ChartCard
      title={title}
      aside={
        <span className="flex items-center gap-3 text-xs text-muted-foreground">
          <span className="flex items-center gap-1">
            <svg viewBox="0 0 10 10" className="size-2.5" aria-hidden="true">
              <rect
                x="1.5"
                y="1.5"
                width="7"
                height="7"
                transform="rotate(45 5 5)"
                className="fill-[var(--series-1)]"
              />
            </svg>
            {m.insights_asked()}
          </span>
          <span className="flex items-center gap-1">
            <svg viewBox="0 0 10 10" className="size-2.5" aria-hidden="true">
              <circle cx="5" cy="5" r="4" className="fill-[var(--series-2)]" />
            </svg>
            {m.insights_offer()}
          </span>
          <span className="flex items-center gap-1">
            <span
              className="h-0.5 w-3 rounded bg-muted-foreground"
              aria-hidden="true"
            />
            {m.insights_posted()}
          </span>
        </span>
      }
      chart={
        <div className="grid grid-cols-[minmax(0,8rem)_1fr] items-center gap-x-3 gap-y-1">
          {group.points.map((p) => {
            const label = [
              p.company,
              p.posted_min !== undefined || p.posted_max !== undefined
                ? `${m.insights_posted()} ${[p.posted_min, p.posted_max]
                    .filter((v) => v !== undefined)
                    .map((v) => money(v as number))
                    .join('–')}`
                : '',
              p.asked !== undefined
                ? `${m.insights_asked()} ${money(p.asked)}`
                : '',
              p.offer_base !== undefined
                ? `${m.insights_offer()} ${money(p.offer_base)}`
                : '',
            ]
              .filter(Boolean)
              .join(', ');
            return (
              <div key={p.application_id} className="contents">
                <span
                  className="truncate text-sm"
                  title={`${p.title} — ${p.company}`}
                >
                  {p.company}
                </span>
                <div
                  role="img"
                  aria-label={label}
                  title={label}
                  className="relative h-6"
                >
                  <span className="absolute inset-x-0 top-1/2 h-px bg-border" />
                  {p.posted_min !== undefined && p.posted_max !== undefined && (
                    <span
                      className="absolute top-1/2 h-0.5 -translate-y-1/2 rounded-full bg-muted-foreground"
                      style={{
                        left: `${x(p.posted_min)}%`,
                        width: `${x(p.posted_max) - x(p.posted_min)}%`,
                      }}
                    />
                  )}
                  {p.asked !== undefined && (
                    <span
                      className="absolute top-1/2 size-2.5 -translate-x-1/2 -translate-y-1/2 rotate-45 bg-[var(--series-1)] ring-2 ring-card"
                      style={{ left: `${x(p.asked)}%` }}
                    />
                  )}
                  {p.offer_base !== undefined && (
                    <span
                      className="absolute top-1/2 size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[var(--series-2)] ring-2 ring-card"
                      style={{ left: `${x(p.offer_base)}%` }}
                    />
                  )}
                </div>
              </div>
            );
          })}
          <span />
          <div className="flex justify-between text-xs text-muted-foreground tabular-nums">
            <span>{money(min)}</span>
            <span>{money(max)}</span>
          </div>
        </div>
      }
      table={
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{m.track_col_role()}</TableHead>
              <TableHead className="text-right">
                {m.insights_posted()}
              </TableHead>
              <TableHead className="text-right">{m.insights_asked()}</TableHead>
              <TableHead className="text-right">{m.insights_offer()}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {group.points.map((p) => (
              <TableRow key={p.application_id}>
                <TableCell>{p.company}</TableCell>
                <TableCell className="text-right tabular-nums">
                  {[p.posted_min, p.posted_max]
                    .filter((v) => v !== undefined)
                    .map((v) => money(v as number))
                    .join(' – ') || '—'}
                </TableCell>
                <TableCell className="text-right tabular-nums">
                  {p.asked !== undefined ? money(p.asked) : '—'}
                </TableCell>
                <TableCell className="text-right tabular-nums">
                  {p.offer_base !== undefined ? money(p.offer_base) : '—'}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      }
    />
  );
}

const PERIODS: readonly InsightsPeriod[] = ['30d', '90d', 'all'];
const periodName = (p: InsightsPeriod) =>
  ({
    '30d': m.insights_period_30d,
    '90d': m.insights_period_90d,
    all: m.insights_period_all,
  })[p]();

/** Insights: a third view of Applications — measures with their denominators. */
export function InsightsView({
  client,
  period,
  onPeriod,
  onSetGoal,
}: InsightsViewProps) {
  const [data, setData] = useState<Insights | null>(null);
  const [failed, setFailed] = useState(false);
  const [generation, setGeneration] = useState(0);

  useEffect(() => {
    let alive = true;
    setFailed(false);
    track(`insights-${period}`);
    client
      .insights(period, viewerZone(), weekStart())
      .then((next) => alive && setData(next))
      .catch(() => alive && setFailed(true));
    return () => {
      alive = false;
    };
  }, [client, period, generation]);

  const switcher = (
    <div
      className="flex flex-wrap items-center gap-1"
      role="group"
      aria-label={m.insights_period()}
    >
      {PERIODS.map((p) => (
        <Button
          key={p}
          size="sm"
          variant={p === period ? 'secondary' : 'ghost'}
          aria-pressed={p === period}
          onClick={() => onPeriod(p)}
        >
          {periodName(p)}
        </Button>
      ))}
    </div>
  );

  if (failed) {
    return (
      <div className="grid gap-3">
        {switcher}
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
      </div>
    );
  }
  if (!data || data.period !== period) {
    return (
      <div className="grid gap-3" aria-busy="true">
        {switcher}
        <Skeleton className="h-6 w-2/3" />
        <Skeleton className="h-56 w-full" />
      </div>
    );
  }

  const r = data.response;
  return (
    <div className="grid gap-4">
      {switcher}
      {data.applied === 0 ? (
        <div className="grid justify-items-center gap-2 rounded-xl border border-dashed p-10 text-center">
          <p className="font-medium">
            {period === 'all'
              ? m.insights_empty_all()
              : m.insights_empty({ period: periodName(period).toLowerCase() })}
          </p>
          <p className="text-sm text-muted-foreground">
            {data.saved > 0
              ? m.insights_empty_saved({ n: data.saved })
              : period === 'all'
                ? m.insights_empty_hint_all()
                : m.insights_empty_hint()}
          </p>
        </div>
      ) : (
        <>
          <p className="text-lg">
            {[
              m.insights_headline_applied({ n: data.applied }),
              m.insights_headline_responded({ rate: rateText(r) }),
              r.median_days !== undefined &&
                m.insights_headline_median({
                  days: formatNumber(r.median_days, {
                    maximumFractionDigits: 1,
                  }),
                }),
              m.insights_headline_waiting({ n: r.waiting }),
            ]
              .filter(Boolean)
              .join(' · ')}
          </p>
          <div className="grid gap-4 lg:grid-cols-2">
            <ChartCard
              title={m.insights_funnel()}
              aside={
                <span className="text-xs text-muted-foreground">
                  {m.insights_closed({
                    rejected: data.closed.rejected,
                    withdrawn: data.closed.withdrawn,
                    none: data.closed.no_response,
                  })}
                </span>
              }
              chart={<FunnelBars data={data} />}
              table={<FunnelTable data={data} />}
            />
            <Weekly
              data={data}
              onSetGoal={async (goal) => {
                await onSetGoal(goal);
                setGeneration((g) => g + 1);
              }}
            />
            <Tailored data={data} />
            <BySource data={data} />
          </div>
          {data.salary.map((group) => (
            <Salary key={`${group.currency}-${group.period}`} group={group} />
          ))}
        </>
      )}
    </div>
  );
}
