import { Hono } from 'hono';
import { z } from 'zod';
import {
  InsightsPeriodSchema,
  deriveInsights,
  isValidTimeZone,
} from '@resumegraph/core';
import type { RunsDeps } from '../composition.js';
import { allApplications } from './application-links.js';

const QuerySchema = z.object({
  period: InsightsPeriodSchema.default('30d'),
  tz: z.string().max(64).optional(),
  week_start: z.coerce.number().int().min(0).max(6).default(1),
});

/**
 * `GET /insights` (#128): the job search's measures, derived on request from the
 * owner's applications — archived ones included — and never stored.
 */
export function insightsRoutes(deps: RunsDeps): Hono {
  const r = new Hono();

  r.get('/insights', async (c) => {
    const owner = await deps.owner(c);
    const query = QuerySchema.safeParse(c.req.query());
    if (!query.success) {
      return c.json(
        {
          error: 'invalid_request',
          issues: query.error.issues.map((i) => ({
            path: i.path.join('.'),
            message: i.message,
          })),
        },
        400,
      );
    }
    const { period, tz, week_start } = query.data;
    const [applications, runs, profile] = await Promise.all([
      allApplications(deps, owner),
      deps.runStore.listByOwner(owner),
      deps.profileStore.get(owner),
    ]);
    return c.json(
      deriveInsights({
        applications,
        tailoredRuns: new Set(
          runs
            .filter((run) => run.origin !== 'scratch')
            .map((run) => run.run_id),
        ),
        period,
        now: new Date(),
        timeZone: tz && isValidTimeZone(tz) ? tz : 'UTC',
        weekStart: week_start,
        ...(profile?.weekly_application_goal && {
          goal: profile.weekly_application_goal,
        }),
      }),
    );
  });

  return r;
}
