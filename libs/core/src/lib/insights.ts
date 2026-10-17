import { z } from 'zod';
import {
  ApplicationSourceSchema,
  PayPeriodSchema,
  type ApplicationStage,
  type ApplicationView,
  type PipelineStage,
} from './application.js';
import { addDaysToDate } from './reminder.js';
import { zonedDateTime } from './time-zone.js';

/*
 * Job-search insights (#128): every definition in one place, derived on read
 * from the tracker and never stored.
 */

/** Below this many cases a rate is not given — only the count of a count. */
export const MIN_SAMPLE = 5;

export const InsightsPeriodSchema = z.enum(['30d', '90d', 'all']);
export type InsightsPeriod = z.infer<typeof InsightsPeriodSchema>;

/** `rate` is present only when `of` reaches {@link MIN_SAMPLE}. */
export const RateSchema = z.object({
  n: z.number().int(),
  of: z.number().int(),
  rate: z.number().optional(),
});
export type Rate = z.infer<typeof RateSchema>;

export function rateOf(n: number, of: number): Rate {
  return of >= MIN_SAMPLE ? { n, of, rate: n / of } : { n, of };
}

const FUNNEL = [
  'applied',
  'screening',
  'interviewing',
  'offer',
  'accepted',
] as const;
const ORDER: readonly ApplicationStage[] = [
  'saved',
  'applied',
  'screening',
  'interviewing',
  'offer',
  'accepted',
];
const RESPONSE: ReadonlySet<ApplicationStage> = new Set([
  'screening',
  'interviewing',
  'offer',
  'accepted',
  'rejected',
]);

export const InsightsSchema = z.object({
  period: InsightsPeriodSchema,
  applied: z.number().int(),
  /** Open applications still in Saved: not sent, so not counted — said so. */
  saved: z.number().int(),
  funnel: z.array(
    RateSchema.extend({
      stage: z.enum(FUNNEL),
      /** Applications that reached this stage; `n`/`of` is from the previous one. */
      reached: z.number().int(),
    }),
  ),
  closed: z.object({
    rejected: z.number().int(),
    withdrawn: z.number().int(),
    no_response: z.number().int(),
  }),
  response: RateSchema.extend({
    median_days: z.number().optional(),
    waiting: z.number().int(),
  }),
  weekly: z.array(
    z.object({ week_start: z.string(), applied: z.number().int() }),
  ),
  goal: z.number().int().optional(),
  by_source: z.array(
    RateSchema.extend({
      source: z.union([ApplicationSourceSchema, z.literal('unknown')]),
    }),
  ),
  /** Given only when both groups reach the minimum; the counts otherwise. */
  tailored: z.union([
    z.object({
      ready: z.literal(true),
      tailored: RateSchema,
      not_tailored: RateSchema,
    }),
    z.object({
      ready: z.literal(false),
      tailored_count: z.number().int(),
      not_tailored_count: z.number().int(),
    }),
  ]),
  salary: z.array(
    z.object({
      currency: z.string(),
      period: PayPeriodSchema,
      points: z.array(
        z.object({
          application_id: z.string(),
          title: z.string(),
          company: z.string(),
          posted_min: z.number().optional(),
          posted_max: z.number().optional(),
          asked: z.number().optional(),
          offer_base: z.number().optional(),
        }),
      ),
    }),
  ),
});
export type Insights = z.infer<typeof InsightsSchema>;

type AppForInsights = Pick<
  ApplicationView,
  | 'id'
  | 'title'
  | 'company'
  | 'stage'
  | 'stage_history'
  | 'applied_at'
  | 'source'
  | 'documents'
> & {
  archived?: boolean;
  compensation?: {
    currency: string;
    period: z.infer<typeof PayPeriodSchema>;
    posted_min?: number;
    posted_max?: number;
    asked?: number;
    offer?: { base?: number };
  };
};

/** Reached a stage: it, or any later pipeline stage, is in its history. */
export function reached(app: AppForInsights, stage: PipelineStage): boolean {
  const at = ORDER.indexOf(stage);
  return app.stage_history.some((e) => {
    const i = ORDER.indexOf(e.stage);
    return i >= at && i >= 0;
  });
}

/** When the employer first answered — screening on, or a rejection — after applying. */
export function respondedAt(app: AppForInsights): string | undefined {
  if (!app.applied_at) return undefined;
  const applied = app.applied_at;
  return app.stage_history.find((e) => RESPONSE.has(e.stage) && e.at >= applied)
    ?.at;
}

const median = (values: number[]) => {
  if (values.length === 0) return undefined;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2
    ? (sorted[mid] as number)
    : ((sorted[mid - 1] as number) + (sorted[mid] as number)) / 2;
};

const PERIOD_DAYS: Record<InsightsPeriod, number | undefined> = {
  '30d': 30,
  '90d': 90,
  all: undefined,
};

const weekStartOf = (date: string, first: number) => {
  const dow = new Date(`${date}T00:00:00Z`).getUTCDay();
  return addDaysToDate(date, -((dow - first + 7) % 7));
};

export function deriveInsights(input: {
  /** Every application, archived ones included. */
  applications: readonly AppForInsights[];
  /** Runs tailored to a posting; a link to one makes an application tailored. */
  tailoredRuns: ReadonlySet<string>;
  period: InsightsPeriod;
  now: Date;
  timeZone: string;
  /** 0 = Sunday … 6 = Saturday, the reader's locale's first day. */
  weekStart: number;
  goal?: number;
}): Insights {
  const { now, timeZone, period } = input;
  const days = PERIOD_DAYS[period];
  const since = days
    ? new Date(now.getTime() - days * 86_400_000).toISOString()
    : '';
  const sent = input.applications.filter((a) => a.applied_at);
  const inPeriod = sent.filter((a) => (a.applied_at as string) >= since);

  /* A withdrawal before any answer is neither a response nor waiting. */
  const counted = inPeriod.filter(
    (a) => a.stage !== 'withdrawn' || respondedAt(a),
  );
  const answered = counted.filter((a) => respondedAt(a));
  const waiting = counted.filter(
    (a) => a.stage === 'applied' && !respondedAt(a),
  ).length;
  const dayCounts = answered.map(
    (a) =>
      (Date.parse(respondedAt(a) as string) -
        Date.parse(a.applied_at as string)) /
      86_400_000,
  );
  const medianDays = median(dayCounts);

  const funnel = FUNNEL.map((stage, i) => {
    const here = inPeriod.filter((a) => reached(a, stage)).length;
    const previous =
      i === 0
        ? inPeriod.length
        : inPeriod.filter((a) => reached(a, FUNNEL[i - 1] as PipelineStage))
            .length;
    return { stage, reached: here, ...rateOf(here, previous) };
  });

  const today = zonedDateTime(now, timeZone).date;
  const thisWeek = weekStartOf(today, input.weekStart);
  const weeks = Array.from({ length: 12 }, (_, i) =>
    addDaysToDate(thisWeek, (i - 11) * 7),
  );
  const perWeek = new Map(weeks.map((w) => [w, 0]));
  for (const a of sent) {
    const week = weekStartOf(
      zonedDateTime(new Date(a.applied_at as string), timeZone).date,
      input.weekStart,
    );
    if (perWeek.has(week)) perWeek.set(week, (perWeek.get(week) ?? 0) + 1);
  }

  const sources = new Map<string, AppForInsights[]>();
  for (const a of counted) {
    const key = a.source ?? 'unknown';
    sources.set(key, [...(sources.get(key) ?? []), a]);
  }

  const isTailored = (a: AppForInsights) =>
    (a.documents ?? []).some(
      (d) => d.kind === 'resume' && input.tailoredRuns.has(d.id),
    );
  const tailoredGroup = counted.filter(isTailored);
  const plainGroup = counted.filter((a) => !isTailored(a));
  const groupRate = (group: AppForInsights[]) =>
    rateOf(group.filter((a) => respondedAt(a)).length, group.length);

  const salary = new Map<string, Insights['salary'][number]>();
  for (const a of inPeriod) {
    const c = a.compensation;
    if (!c) continue;
    const figures = {
      ...(c.posted_min !== undefined && { posted_min: c.posted_min }),
      ...(c.posted_max !== undefined && { posted_max: c.posted_max }),
      ...(c.asked !== undefined && { asked: c.asked }),
      ...(c.offer?.base !== undefined && { offer_base: c.offer.base }),
    };
    if (Object.keys(figures).length === 0) continue;
    const key = `${c.currency}|${c.period}`;
    const group = salary.get(key) ?? {
      currency: c.currency,
      period: c.period,
      points: [],
    };
    group.points.push({
      application_id: a.id,
      title: a.title,
      company: a.company,
      ...figures,
    });
    salary.set(key, group);
  }

  return {
    period,
    applied: inPeriod.length,
    saved: input.applications.filter((a) => a.stage === 'saved' && !a.archived)
      .length,
    funnel,
    closed: {
      rejected: inPeriod.filter((a) => a.stage === 'rejected').length,
      withdrawn: inPeriod.filter((a) => a.stage === 'withdrawn').length,
      no_response: inPeriod.filter((a) => a.stage === 'no_response').length,
    },
    response: {
      ...rateOf(answered.length, counted.length),
      ...(medianDays !== undefined && {
        median_days: Math.round(medianDays * 10) / 10,
      }),
      waiting,
    },
    weekly: weeks.map((week_start) => ({
      week_start,
      applied: perWeek.get(week_start) ?? 0,
    })),
    ...(input.goal && { goal: input.goal }),
    by_source: [...sources.entries()]
      .map(([source, group]) => ({
        source: source as Insights['by_source'][number]['source'],
        ...groupRate(group),
      }))
      .sort((a, b) => b.of - a.of),
    tailored:
      tailoredGroup.length >= MIN_SAMPLE && plainGroup.length >= MIN_SAMPLE
        ? {
            ready: true,
            tailored: groupRate(tailoredGroup),
            not_tailored: groupRate(plainGroup),
          }
        : {
            ready: false,
            tailored_count: tailoredGroup.length,
            not_tailored_count: plainGroup.length,
          },
    salary: [...salary.values()],
  };
}
