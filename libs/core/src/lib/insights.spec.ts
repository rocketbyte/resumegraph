import { describe, expect, it } from 'vitest';
import type { ApplicationStage } from './application.js';
import { deriveInsights, rateOf } from './insights.js';

const now = new Date('2026-10-16T12:00:00.000Z');
const ago = (days: number) =>
  new Date(now.getTime() - days * 86_400_000).toISOString();

let n = 0;
function app(
  stages: [ApplicationStage, number][],
  over: Record<string, unknown> = {},
) {
  const history = stages.map(([stage, days]) => ({ stage, at: ago(days) }));
  const applied = history.find((e) => e.stage === 'applied');
  return {
    id: `a${n++}`,
    title: 'Analyst',
    company: 'Acme',
    stage: history.at(-1)?.stage ?? 'saved',
    stage_history: history,
    documents: [],
    ...(applied && { applied_at: applied.at }),
    ...over,
  };
}

const derive = (
  applications: ReturnType<typeof app>[],
  extra: Partial<Parameters<typeof deriveInsights>[0]> = {},
) =>
  deriveInsights({
    applications,
    tailoredRuns: new Set(),
    period: 'all',
    now,
    timeZone: 'UTC',
    weekStart: 1,
    ...extra,
  });

describe('insights', () => {
  it('counts archived applications, and leaves saved ones out', () => {
    const result = derive([
      app([['applied', 10]], { archived: true }),
      app([['saved', 3]]),
    ]);
    expect(result.applied).toBe(1);
    expect(result.saved).toBe(1);
  });

  it('a rejection after applying is an answer; a withdrawal is neither', () => {
    const result = derive([
      app([
        ['applied', 10],
        ['rejected', 4],
      ]),
      app([
        ['applied', 10],
        ['withdrawn', 2],
      ]),
      app([['applied', 3]]),
    ]);
    expect(result.response).toMatchObject({ n: 1, of: 2, waiting: 1 });
    expect(result.response.median_days).toBe(6);
    expect(result.closed).toEqual({
      rejected: 1,
      withdrawn: 1,
      no_response: 0,
    });
  });

  it('gives no rate below five cases', () => {
    expect(rateOf(2, 3)).toEqual({ n: 2, of: 3 });
    expect(rateOf(2, 5)).toEqual({ n: 2, of: 5, rate: 0.4 });
    const result = derive([
      app([
        ['applied', 10],
        ['screening', 8],
        ['interviewing', 6],
      ]),
    ]);
    expect(result.funnel[2]).not.toHaveProperty('rate');
  });

  it('compares tailored only when both groups reach five', () => {
    const tailored = Array.from({ length: 5 }, () =>
      app([['applied', 5]], {
        documents: [{ kind: 'resume', id: 'run-t', linked_at: ago(5) }],
      }),
    );
    const plain = Array.from({ length: 3 }, () => app([['applied', 5]]));
    const result = derive([...tailored, ...plain], {
      tailoredRuns: new Set(['run-t']),
    });
    expect(result.tailored).toEqual({
      ready: false,
      tailored_count: 5,
      not_tailored_count: 3,
    });
  });

  it('never groups salaries across currencies', () => {
    const result = derive([
      app([['applied', 5]], {
        compensation: { currency: 'EUR', period: 'year', asked: 70_000 },
      }),
      app([['applied', 5]], {
        compensation: { currency: 'USD', period: 'year', asked: 90_000 },
      }),
    ]);
    expect(result.salary.map((g) => g.currency).sort()).toEqual(['EUR', 'USD']);
  });

  it('puts an application in its week where the owner lives', () => {
    /* Sunday 23:30 UTC is already Monday in Tokyo. */
    const late = app([['applied', 0]], {
      applied_at: '2026-10-11T23:30:00.000Z',
    });
    const utc = derive([late]).weekly.find((w) => w.applied === 1);
    const tokyo = derive([late], { timeZone: 'Asia/Tokyo' }).weekly.find(
      (w) => w.applied === 1,
    );
    expect(utc?.week_start).toBe('2026-10-05');
    expect(tokyo?.week_start).toBe('2026-10-12');
  });
});
