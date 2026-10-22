import { describe, expect, it } from 'vitest';
import {
  ApplicationViewSchema,
  DocumentLinkIndexEntrySchema,
  ImportRunsResultSchema,
  type RunStore,
} from '@resumegraph/core';
import { createApp } from '../app.js';
import { buildDeps } from '../composition.js';
import {
  createInMemoryApplicationStore,
  createInMemoryCoverLetterStore,
  createInMemoryRunStore,
} from '../dev/memory.js';
import { sampleCoverLetter, sampleJobSpec } from '../dev/samples.js';
import { createTestMetering } from '../testing/in-memory-meter.js';
import {
  FakeLlm,
  sampleGapReport,
  sampleJobSpec as analysedSpec,
} from '../testing/fake-llm.js';

function makeApp(owner = 'user-1', llm?: FakeLlm) {
  const metering = createTestMetering();
  const runStore = createInMemoryRunStore();
  const coverLetterStore = createInMemoryCoverLetterStore();
  const applicationStore = createInMemoryApplicationStore();
  const deps = { runStore, coverLetterStore, applicationStore };
  const appFor = (who: string) =>
    createApp(
      buildDeps({
        ...deps,
        ...(llm && {
          llm,
          routing: {
            writerModel: 'w',
            analystModel: 'a',
            extractorModel: 'e',
          },
        }),
        meter: metering.meter,
        usageView: metering.usageView,
        owner: () => who,
      }),
    );
  return { app: appFor(owner), appFor, metering, ...deps };
}

type App = ReturnType<typeof makeApp>['app'];

const send = (
  app: App,
  method: string,
  path: string,
  body?: unknown,
  headers: Record<string, string> = {},
) =>
  app.request(path, {
    method,
    headers: { 'content-type': 'application/json', ...headers },
    ...(body !== undefined && { body: JSON.stringify(body) }),
  });

async function doneRun(
  store: RunStore,
  owner = 'user-1',
  spec: Partial<typeof sampleJobSpec> = {},
) {
  const run = await store.create({
    owner_id: owner,
    resume_text: 'RESUME-TEXT',
    job_text: 'POSTING-TEXT',
  });
  await store.update(run.run_id, owner, {
    job_spec: { ...sampleJobSpec, ...spec },
    status: 'done',
  });
  return run.run_id;
}

async function created(res: Response) {
  expect(res.status).toBe(201);
  return ApplicationViewSchema.parse(await res.json());
}

describe('tracking a tailored run', () => {
  it('creates from the run with its posting, and its letters linked', async () => {
    const { app, runStore, coverLetterStore } = makeApp();
    const runId = await doneRun(runStore);
    const letter = await coverLetterStore.save({
      owner_id: 'user-1',
      run_id: runId,
      letter: sampleCoverLetter,
    });

    const view = await created(
      await send(app, 'POST', '/applications', { from_run_id: runId }),
    );

    expect(view.title).toBe(sampleJobSpec.title);
    expect(view.company).toBe('Acme');
    expect(view.stage).toBe('applied');
    expect(view.posting_text).toBe('POSTING-TEXT');
    expect(view.documents.map((d) => [d.kind, d.id])).toEqual([
      ['resume', runId],
      ['cover_letter', letter.id],
    ]);
  });

  it('is idempotent: tracking the run again answers the same application', async () => {
    const { app, runStore } = makeApp();
    const runId = await doneRun(runStore);
    const first = await created(
      await send(app, 'POST', '/applications', { from_run_id: runId }),
    );

    const again = await send(app, 'POST', '/applications', {
      from_run_id: runId,
    });

    expect(again.status).toBe(200);
    expect(ApplicationViewSchema.parse(await again.json()).id).toBe(first.id);
  });

  it('asks for the company when the posting named none', async () => {
    const { app, runStore } = makeApp();
    const runId = await doneRun(runStore, 'user-1', { company: '' });

    const res = await send(app, 'POST', '/applications', {
      from_run_id: runId,
    });
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: 'no_company' });

    await created(
      await send(app, 'POST', '/applications', {
        from_run_id: runId,
        company: 'Globex',
      }),
    );
  });

  it("treats another account's run as missing", async () => {
    const { appFor, runStore } = makeApp();
    const runId = await doneRun(runStore, 'user-2');
    const res = await send(appFor('user-1'), 'POST', '/applications', {
      from_run_id: runId,
    });
    expect(res.status).toBe(404);
  });

  it('imports several runs, skipping each that cannot be tracked with its reason', async () => {
    const { app, runStore } = makeApp();
    const tracked = await doneRun(runStore);
    await send(app, 'POST', '/applications', { from_run_id: tracked });
    const fresh = await doneRun(runStore);
    const noCompany = await doneRun(runStore, 'user-1', { company: '' });
    const noPosting = (
      await runStore.create({ owner_id: 'user-1', resume_text: 'R' })
    ).run_id;

    const res = await send(app, 'POST', '/applications/import', {
      runs: [
        { run_id: tracked },
        { run_id: fresh },
        { run_id: noCompany },
        { run_id: noPosting },
        { run_id: 'missing' },
      ],
    });

    expect(res.status).toBe(201);
    const result = ImportRunsResultSchema.parse(await res.json());
    expect(result.created).toHaveLength(1);
    expect(result.skipped).toEqual([
      { run_id: tracked, reason: 'already_tracked' },
      { run_id: noCompany, reason: 'no_company' },
      { run_id: noPosting, reason: 'no_posting' },
      { run_id: 'missing', reason: 'not_found' },
    ]);
  });
});

describe('linking documents', () => {
  it("links the owner's documents and refuses another account's as missing", async () => {
    const { app, runStore } = makeApp();
    const app_ = await created(
      await send(app, 'POST', '/applications', {
        title: 'Analyst',
        company: 'Acme',
      }),
    );
    const mine = await doneRun(runStore);
    const theirs = await doneRun(runStore, 'user-2');

    const linked = await send(
      app,
      'PUT',
      `/applications/${app_.id}/documents`,
      {
        kind: 'resume',
        id: mine,
      },
    );
    expect(linked.status).toBe(200);
    const foreign = await send(
      app,
      'PUT',
      `/applications/${app_.id}/documents`,
      { kind: 'resume', id: theirs },
    );
    expect(foreign.status).toBe(404);

    const unlinked = await send(
      app,
      'DELETE',
      `/applications/${app_.id}/documents/resume/${mine}`,
    );
    expect(
      ApplicationViewSchema.parse(await unlinked.json()).documents,
    ).toEqual([]);
  });

  it('the link index carries ids, role, company and stage — no posting or notes', async () => {
    const { app, runStore } = makeApp();
    const runId = await doneRun(runStore);
    await send(app, 'POST', '/applications', { from_run_id: runId });

    const res = await send(app, 'GET', '/applications/document-links');
    const text = await res.text();
    const [entry] = DocumentLinkIndexEntrySchema.array().parse(
      JSON.parse(text),
    );

    expect(entry).toMatchObject({
      kind: 'resume',
      id: runId,
      stage: 'applied',
    });
    expect(text).not.toContain('POSTING-TEXT');
  });

  it('deleting a resume unlinks it from every application', async () => {
    const { app, runStore } = makeApp();
    const runId = await doneRun(runStore);
    const view = await created(
      await send(app, 'POST', '/applications', { from_run_id: runId }),
    );

    expect((await send(app, 'DELETE', `/runs/${runId}`)).status).toBeLessThan(
      300,
    );

    const after = ApplicationViewSchema.parse(
      await (await send(app, 'GET', `/applications/${view.id}`)).json(),
    );
    expect(after.documents).toEqual([]);
  });
});

describe('recording what was sent', () => {
  async function saved(app: App) {
    return created(
      await send(app, 'POST', '/applications', {
        title: 'Analyst',
        company: 'Acme',
        compensation: { currency: 'EUR', period: 'year' },
      }),
    );
  }

  it('moves a saved application to applied, links the resume and keeps the ask', async () => {
    const { app, runStore } = makeApp();
    const view = await saved(app);
    const runId = await doneRun(runStore);

    const res = await send(app, 'PUT', `/applications/${view.id}/submission`, {
      run_id: runId,
      asked: { amount: 78000, currency: 'EUR', period: 'year' },
    });

    expect(res.status).toBe(200);
    const after = ApplicationViewSchema.parse(await res.json());
    expect(after.stage).toBe('applied');
    expect(after.submission?.run_id).toBe(runId);
    expect(after.compensation?.asked).toBe(78000);
    expect(after.documents.some((d) => d.id === runId)).toBe(true);
  });

  it('keeps a later stage, and refuses an ask in another currency', async () => {
    const { app, runStore } = makeApp();
    const view = await saved(app);
    await send(app, 'PUT', `/applications/${view.id}/stage`, {
      stage: 'screening',
    });
    const runId = await doneRun(runStore);

    const mismatch = await send(
      app,
      'PUT',
      `/applications/${view.id}/submission`,
      {
        run_id: runId,
        asked: { amount: 90000, currency: 'USD', period: 'year' },
      },
    );
    expect(mismatch.status).toBe(400);

    const res = await send(app, 'PUT', `/applications/${view.id}/submission`, {
      run_id: runId,
    });
    expect(ApplicationViewSchema.parse(await res.json()).stage).toBe(
      'screening',
    );
  });

  it('refuses a run that has not finished', async () => {
    const { app, runStore } = makeApp();
    const view = await saved(app);
    const pending = await runStore.create({
      owner_id: 'user-1',
      resume_text: 'R',
      job_text: 'J',
    });
    const res = await send(app, 'PUT', `/applications/${view.id}/submission`, {
      run_id: pending.run_id,
    });
    expect(res.status).toBe(404);
  });
});

describe('tailoring from an application', () => {
  it('analyses the posting kept on the application and links the run', async () => {
    const llm = new FakeLlm([analysedSpec, sampleGapReport]);
    const { app, runStore } = makeApp('user-1', llm);
    const view = await created(
      await send(app, 'POST', '/applications', {
        title: 'SRE',
        company: 'Acme',
        posting_text: 'KEPT-POSTING',
      }),
    );

    const res = await send(app, 'POST', '/runs', {
      resume_text: 'RESUME',
      application_id: view.id,
    });

    expect(res.status).toBe(200);
    const { run_id } = (await res.json()) as { run_id: string };
    expect((await runStore.get(run_id, 'user-1'))?.job_text).toBe(
      'KEPT-POSTING',
    );
    const after = ApplicationViewSchema.parse(
      await (await send(app, 'GET', `/applications/${view.id}`)).json(),
    );
    expect(after.documents.map((d) => d.id)).toEqual([run_id]);
  });

  it('refuses an application with no posting before spending anything', async () => {
    const llm = new FakeLlm([]);
    const { app } = makeApp('user-1', llm);
    const view = await created(
      await send(app, 'POST', '/applications', {
        title: 'SRE',
        company: 'Acme',
      }),
    );

    const res = await send(app, 'POST', '/runs', {
      resume_text: 'RESUME',
      application_id: view.id,
    });

    expect(res.status).toBe(400);
    expect(llm.calls).toHaveLength(0);
  });
});
