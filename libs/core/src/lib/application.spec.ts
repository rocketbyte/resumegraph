import { describe, expect, it } from 'vitest';
import {
  APPLICATION_LIMITS,
  ApplicationPatchSchema,
  CompensationSchema,
  NewApplicationSchema,
  applicationEtag,
  applyApplicationPatch,
  applyStageChange,
  lastPipelineStage,
  newApplicationRecord,
  toApplicationSummary,
  versionFromIfMatch,
  type ApplicationRecord,
} from './application.js';

const created = new Date('2026-10-01T09:00:00.000Z');
const now = new Date('2026-10-16T12:00:00.000Z');

function app(overrides: Partial<ApplicationRecord> = {}): ApplicationRecord {
  return {
    ...newApplicationRecord(
      NewApplicationSchema.parse({ title: 'Data Analyst', company: 'Acme' }),
      { id: 'a1', owner_id: 'u1' },
      created,
    ),
    ...overrides,
  };
}

function move(
  record: ApplicationRecord,
  to: Parameters<typeof applyStageChange>[1],
  at?: string,
) {
  const result = applyStageChange(record, to, at, now);
  if (!result.ok || !result.changed) throw new Error('expected a change');
  return result.next;
}

describe('creating an application', () => {
  it('needs only a role and a company, and starts saved', () => {
    const record = app();
    expect(record.stage).toBe('saved');
    expect(record.tags).toEqual([]);
    expect(record.version).toBe(1);
    expect(record.stage_history).toEqual([
      { stage: 'saved', at: created.toISOString() },
    ]);
    expect(record.applied_at).toBeUndefined();
  });

  it('refuses a missing company', () => {
    expect(NewApplicationSchema.safeParse({ title: 'Analyst' }).success).toBe(
      false,
    );
  });

  it.each(['javascript:alert(1)', 'http://jobs.example/1', 'not a url'])(
    'refuses the posting link %s',
    (posting_url) => {
      expect(
        NewApplicationSchema.safeParse({
          title: 'Analyst',
          company: 'Acme',
          posting_url,
        }).success,
      ).toBe(false);
    },
  );

  it('refuses a field it does not define', () => {
    expect(
      NewApplicationSchema.safeParse({
        title: 'Analyst',
        company: 'Acme',
        recruiter: 'Ana',
      }).success,
    ).toBe(false);
  });

  it('created straight into interviewing counts as applied', () => {
    const record = newApplicationRecord(
      NewApplicationSchema.parse({
        title: 'Analyst',
        company: 'Acme',
        stage: 'interviewing',
      }),
      { id: 'a2', owner_id: 'u1' },
      created,
    );
    expect(record.applied_at).toBe(created.toISOString());
  });
});

describe('compensation', () => {
  it('refuses a posted range with its ends reversed', () => {
    expect(
      CompensationSchema.safeParse({
        currency: 'USD',
        period: 'year',
        posted_min: 160_000,
        posted_max: 140_000,
      }).success,
    ).toBe(false);
  });

  it('refuses cents and a lowercase currency', () => {
    expect(
      CompensationSchema.safeParse({
        currency: 'USD',
        period: 'year',
        asked: 1.5,
      }).success,
    ).toBe(false);
    expect(
      CompensationSchema.safeParse({ currency: 'usd', period: 'year' }).success,
    ).toBe(false);
  });
});

describe('applyStageChange', () => {
  it('skipping to interviewing stamps the applied date and history', () => {
    const next = move(app(), 'interviewing');
    expect(next.applied_at).toBe(now.toISOString());
    expect(next.stage_history.at(-1)).toEqual({
      stage: 'interviewing',
      at: now.toISOString(),
    });
    expect(next.version).toBe(2);
  });

  it('keeps the first applied date when the application moves on', () => {
    const applied = move(app(), 'applied', '2026-10-05T10:00:00.000Z');
    expect(move(applied, 'screening').applied_at).toBe(
      '2026-10-05T10:00:00.000Z',
    );
  });

  it('sets the closed date on closing and clears it on reopening', () => {
    const closed = move(move(app(), 'interviewing'), 'rejected');
    expect(closed.closed_at).toBe(now.toISOString());
    const reopened = move(closed, 'interviewing');
    expect(reopened.closed_at).toBeUndefined();
    expect('closed_at' in reopened).toBe(false);
  });

  it('accepts a backdated change', () => {
    const next = move(app(), 'rejected', '2026-10-13T08:00:00.000Z');
    expect(next.stage_history.at(-1)?.at).toBe('2026-10-13T08:00:00.000Z');
  });

  it('refuses a change dated in the future or before creation', () => {
    expect(
      applyStageChange(app(), 'applied', '2026-10-17T00:00:00.000Z', now),
    ).toEqual({
      ok: false,
      reason: 'future',
    });
    expect(
      applyStageChange(app(), 'applied', '2026-09-30T00:00:00.000Z', now),
    ).toEqual({
      ok: false,
      reason: 'before_creation',
    });
  });

  it('moving to the current stage changes nothing', () => {
    expect(applyStageChange(app(), 'saved', undefined, now)).toEqual({
      ok: true,
      changed: false,
    });
  });

  it('caps the history and never drops its first entry', () => {
    let record = app();
    for (let i = 0; i < APPLICATION_LIMITS.historyCap + 5; i++) {
      record = move(record, i % 2 === 0 ? 'applied' : 'screening');
    }
    expect(record.stage_history).toHaveLength(APPLICATION_LIMITS.historyCap);
    expect(record.stage_history[0]).toEqual({
      stage: 'saved',
      at: created.toISOString(),
    });
    expect(record.stage_history.at(-1)?.stage).toBe(record.stage);
  });

  it('reopen returns to the last pipeline stage held', () => {
    expect(
      lastPipelineStage(move(move(app(), 'interviewing'), 'rejected')),
    ).toBe('interviewing');
  });
});

describe('editing', () => {
  it('replaces with a value, removes with null, leaves the rest', () => {
    const record = app({ location: 'Berlin', interest: 4 });
    const next = applyApplicationPatch(
      record,
      ApplicationPatchSchema.parse({ location: null, title: 'Senior Analyst' }),
      now,
    );
    expect(next.title).toBe('Senior Analyst');
    expect('location' in next).toBe(false);
    expect(next.interest).toBe(4);
    expect(next.version).toBe(record.version + 1);
  });

  it('a required field cannot be cleared', () => {
    expect(ApplicationPatchSchema.safeParse({ company: null }).success).toBe(
      false,
    );
  });
});

describe('the summary', () => {
  it('carries the figures and none of the free text', () => {
    const summary = toApplicationSummary(
      app({
        posting_text: 'We are hiring…',
        compensation: {
          currency: 'EUR',
          period: 'year',
          posted_min: 70_000,
          asked: 78_000,
          notes: 'negotiable',
          offer: { base: 76_000, benefits: 'gym' },
        },
      }),
    );
    expect(summary).not.toHaveProperty('posting_text');
    expect(summary).not.toHaveProperty('owner_id');
    expect(summary.compensation).toEqual({
      currency: 'EUR',
      period: 'year',
      posted_min: 70_000,
      asked: 78_000,
      offer: { base: 76_000 },
    });
  });

  it('reads a record from before documents existed as holding none', () => {
    const { documents: _none, ...legacy } = app();
    expect(toApplicationSummary(legacy as ApplicationRecord).documents).toEqual(
      [],
    );
  });
});

describe('entity tags', () => {
  it('round-trips a version and refuses weak or foreign tags', () => {
    expect(versionFromIfMatch(applicationEtag(7))).toBe(7);
    expect(versionFromIfMatch('W/"v7"')).toBeUndefined();
    expect(versionFromIfMatch('"abc"')).toBeUndefined();
    expect(versionFromIfMatch(undefined)).toBeUndefined();
  });
});

describe('documents and submission', () => {
  it('links a document once and refuses past the cap', async () => {
    const { withDocument, APPLICATION_LIMITS: L } =
      await import('./application.js');
    const first = withDocument(app(), 'resume', 'r1', now);
    if (!first.ok || !first.changed) throw new Error('expected a link');
    expect(first.next.documents).toHaveLength(1);
    expect(withDocument(first.next, 'resume', 'r1', now)).toEqual({
      ok: true,
      changed: false,
    });
    const full = app({
      documents: Array.from({ length: L.documents }, (_, i) => ({
        kind: 'resume' as const,
        id: `r${i}`,
        linked_at: created.toISOString(),
      })),
    });
    expect(withDocument(full, 'resume', 'new', now)).toEqual({
      ok: false,
      reason: 'limit',
    });
  });

  it('unlinking a sent resume clears the submission too', async () => {
    const { withoutDocument } = await import('./application.js');
    const sent = app({
      documents: [
        { kind: 'resume', id: 'r1', linked_at: created.toISOString() },
      ],
      submission: {
        at: created.toISOString(),
        run_id: 'r1',
        recorded_at: created.toISOString(),
      },
    });
    const next = withoutDocument(sent, 'resume', 'r1', now);
    expect(next?.documents).toEqual([]);
    expect(next).not.toHaveProperty('submission');
    expect(withoutDocument(app(), 'resume', 'nope', now)).toBeNull();
  });

  it('builds from a run, and refuses without a posting or a company', async () => {
    const { applicationFromRun } = await import('./application.js');
    const run = {
      job_text: 'We are hiring',
      job_spec: { title: 'SRE', company: 'Acme' },
    };
    expect(applicationFromRun(run, undefined)).toEqual({
      ok: true,
      input: {
        title: 'SRE',
        company: 'Acme',
        posting_text: 'We are hiring',
        tags: [],
        stage: 'applied',
      },
    });
    expect(applicationFromRun({ name: 'Blank' }, 'Acme')).toEqual({
      ok: false,
      reason: 'no_posting',
    });
    expect(
      applicationFromRun(
        { ...run, job_spec: { title: 'SRE', company: '' } },
        undefined,
      ),
    ).toEqual({
      ok: false,
      reason: 'no_company',
    });
  });

  it('a submission moves a saved application to applied and records the ask', async () => {
    const { recordSubmission } = await import('./application.js');
    const result = recordSubmission(
      app({
        compensation: { currency: 'EUR', period: 'year', posted_min: 70_000 },
      }),
      {
        run_id: 'r1',
        asked: { amount: 78_000, currency: 'EUR', period: 'year' },
      },
      now,
    );
    if (!result.ok) throw new Error(result.reason);
    expect(result.next.stage).toBe('applied');
    expect(result.next.compensation?.asked).toBe(78_000);
    expect(result.next.documents.map((d) => d.id)).toEqual(['r1']);
    expect(result.next.submission?.run_id).toBe('r1');
  });

  it('keeps a later stage, and refuses an ask in another currency', async () => {
    const { recordSubmission } = await import('./application.js');
    const screening = move(
      app({ compensation: { currency: 'EUR', period: 'year' } }),
      'screening',
    );
    const kept = recordSubmission(screening, { run_id: 'r1' }, now);
    if (!kept.ok) throw new Error(kept.reason);
    expect(kept.next.stage).toBe('screening');
    expect(
      recordSubmission(
        screening,
        { run_id: 'r1', asked: { amount: 1, currency: 'USD', period: 'year' } },
        now,
      ),
    ).toEqual({ ok: false, reason: 'currency_mismatch' });
  });
});
