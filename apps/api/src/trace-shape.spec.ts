import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import * as Sentry from '@sentry/hono/node';
import { createPipeline } from '@resumegraph/agents';
import { UnauthorizedError } from '@resumegraph/core';
import { createApp } from './app.js';
import { buildDeps, type RunsDeps } from './composition.js';
import { sentryTracer, traceStore } from './telemetry.js';
import { createInMemoryRunStore } from './testing/in-memory-run-store.js';
import { createTestMetering } from './testing/in-memory-meter.js';
import {
  createInMemoryApplicationStore,
  createInMemoryInterviewRoundStore,
  createInMemoryReminderStore,
  createInMemoryCareerProfileStore,
  createInMemoryFailureLog,
} from './dev/memory.js';
import { makeReportFailure } from './failures.js';
import { FakeLlm, sampleTailored } from './testing/fake-llm.js';

/**
 * The claim this change makes is that a trace CONTAINS the pipeline steps and
 * the database calls. Typechecking proves none of that — the wrappers could
 * compile perfectly and emit an empty trace.
 *
 * So: initialize a real client with a transport that captures envelopes instead
 * of sending them, run the instrumented code, and read back the spans that were
 * actually produced.
 */

interface CapturedSpan {
  name: string;
  op?: string;
  data: Record<string, unknown>;
  traceId: string;
}

const captured: CapturedSpan[] = [];
const transactions: { name: string; traceId: string }[] = [];
/** Error events, to assert what does and does not get reported as a failure. */
const errors: string[] = [];

/**
 * The SDK emits child spans in two shapes depending on whether span streaming is
 * active: embedded in the transaction's `spans[]`, or as standalone v2 span
 * items whose attributes are `{ value, type }` pairs. Normalize both, because a
 * reader that understands only one silently reports "no spans" for a trace that
 * is perfectly fine — which is exactly the false negative this file exists to
 * rule out.
 */
function collect(envelope: unknown): void {
  const items = (
    envelope as [unknown, [Record<string, unknown>, Record<string, unknown>][]]
  )[1];
  for (const [header, payload] of items) {
    if (String(header['type']) === 'event') {
      const values = (
        (payload['exception'] as { values?: { value?: string }[] })?.values ??
        []
      ).map((v) => String(v.value ?? ''));
      errors.push(...values);
      continue;
    }
    if (payload['type'] === 'transaction') {
      const trace = (
        payload['contexts'] as Record<string, Record<string, string>>
      )?.['trace'];
      const traceId = trace?.['trace_id'] ?? '';
      transactions.push({
        name: String(payload['transaction'] ?? ''),
        traceId,
      });
      for (const span of (payload['spans'] ?? []) as Record<
        string,
        unknown
      >[]) {
        captured.push({
          name: String(span['description'] ?? ''),
          op: span['op'] as string | undefined,
          data: (span['data'] ?? {}) as Record<string, unknown>,
          traceId: String(span['trace_id'] ?? traceId),
        });
      }
      continue;
    }
    if (String(header['type']) !== 'span') continue;
    for (const span of (payload['items'] ?? []) as Record<string, unknown>[]) {
      const attrs = (span['attributes'] ?? {}) as Record<
        string,
        { value: unknown }
      >;
      const data: Record<string, unknown> = {};
      for (const [key, entry] of Object.entries(attrs)) data[key] = entry.value;
      captured.push({
        name: String(span['name'] ?? ''),
        op: data['sentry.op'] as string | undefined,
        data,
        traceId: String(span['trace_id'] ?? ''),
      });
    }
  }
}

beforeAll(() => {
  Sentry.init({
    dsn: 'https://examplePublicKey@o0.ingest.sentry.io/0',
    tracesSampleRate: 1,
    sendDefaultPii: false,
    // Capture rather than send; nothing leaves the process.
    transport: () => ({
      send: async (envelope: unknown) => {
        collect(envelope);
        return {};
      },
      flush: async () => true,
    }),
  });
});

afterAll(async () => {
  await Sentry.close(2000);
});

const routing = {
  writerModel: 'writer-model',
  analystModel: 'analyst-model',
  extractorModel: 'extractor-model',
};

/** A minimal `LlmPort` — this test is about span shape, not model behavior. */
const fakeLlm = {
  structured: async <T>(schema: { parse: (v: unknown) => T }) => ({
    value: schema.parse({
      title: 'SRE',
      company: 'Acme',
      seniority: 'senior',
      requirements: [
        {
          id: 'kubernetes',
          text: 'Operate Kubernetes',
          priority: 'must_have',
          keywords: ['Kubernetes'],
        },
      ],
    }),
    usage: { inputTokens: 11, outputTokens: 22, cacheReadTokens: 33 },
  }),
};

describe('the trace actually contains the work', () => {
  it('records a database span per store call, naming collection and operation', async () => {
    const store = traceStore('runs', {
      async get(id: string) {
        return { id };
      },
      async listByOwner() {
        return [1, 2];
      },
    });

    await Sentry.startSpan(
      { name: 'POST /runs/:id/answers', forceTransaction: true },
      async () => {
        await store.get('abc');
        await store.listByOwner();
      },
    );
    await Sentry.flush(2000);

    const dbSpans = captured.filter((s) => s.op === 'db.query');
    expect(dbSpans.map((s) => s.name)).toEqual(
      expect.arrayContaining([
        'firestore runs.get',
        'firestore runs.listByOwner',
      ]),
    );

    const list = dbSpans.find((s) => s.name.endsWith('listByOwner'));
    expect(list?.data).toMatchObject({
      'db.system': 'firestore',
      'db.collection.name': 'runs',
      'db.operation.name': 'listByOwner',
      // Array returns carry their size, so "slow because it read 4,000 docs" is
      // answerable without opening the trace.
      'cvgs.result_count': 2,
    });
  });

  it('records a span per LangGraph node, nested in the request, with token counts', async () => {
    const pipeline = createPipeline({
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      llm: fakeLlm as any,
      routing,
      tracer: sentryTracer,
    });

    await Sentry.startSpan(
      { name: 'POST /runs', forceTransaction: true },
      async () => {
        // Only `job_analyst` needs to succeed to prove node spans are emitted.
        await pipeline.analyze('RESUME', 'JOB').catch(() => undefined);
      },
    );
    await Sentry.flush(2000);

    const jobAnalyst = captured.find((s) => s.name === 'job_analyst');
    expect(jobAnalyst).toBeDefined();
    expect(jobAnalyst?.op).toBe('gen_ai.invoke_agent');
    expect(jobAnalyst?.data).toMatchObject({
      'gen_ai.request.model': 'extractor-model',
      'gen_ai.usage.input_tokens': 11,
      'gen_ai.usage.output_tokens': 22,
      'gen_ai.usage.cache_read_tokens': 33,
      'cvgs.llm.attempts': 1,
    });

    // One trace, not two. The node span was started deep inside `libs/agents`
    // with no plumbing between the layers — the SDK carries the active span in
    // AsyncLocalStorage — so sharing a trace id is the proof that works.
    const requestTransaction = transactions.find(
      (t) => t.name === 'POST /runs',
    );
    expect(requestTransaction).toBeDefined();
    expect(jobAnalyst?.traceId).toBe(requestTransaction?.traceId);
  });

  it('reports an unhandled error but not a rejected credential', async () => {
    const failing = (err: Error) => async () => {
      throw err;
    };

    // A rejected credential is the system working as designed. Reporting it
    // would bury the failures that are not.
    const reportFailure = makeReportFailure(createInMemoryFailureLog());
    const unauthorized = await createApp({
      owner: failing(new UnauthorizedError()),
      reportFailure,
    } as unknown as RunsDeps).request('/usage');
    await Sentry.flush(2000);
    expect(unauthorized.status).toBe(401);
    expect(errors).toHaveLength(0);

    // The unhandled case: previously an opaque 500 for the caller and nothing at
    // all for the operator. Both deploys that broke in production looked like this.
    const broken = await createApp({
      owner: failing(new Error('firestore unavailable')),
      reportFailure,
    } as unknown as RunsDeps).request('/usage');
    await Sentry.flush(2000);
    expect(broken.status).toBe(500);
    expect(errors).toContain('firestore unavailable');
    // The caller can quote the report.
    const body = (await broken.json()) as { reference?: string };
    expect(body.reference).toEqual(expect.any(String));
  });

  /*
   * A document's name is the first candidate-authored free text a listing
   * carries, and the rule it lives under is that it never reaches telemetry.
   * That rule is kept by the SHAPE of the instrumentation — the store decorator
   * records the collection and the operation, never an argument — which is
   * exactly the kind of claim that holds until someone adds a span "for
   * debugging". So: rename a document through the real app and read back every
   * attribute that was actually emitted.
   */
  it('records a rename without the name the candidate typed', async () => {
    const SECRET = 'zzsecretdocumentnamezz';
    const runStore = traceStore('runs', createInMemoryRunStore());
    const run = await runStore.create({
      owner_id: 'user-1',
      resume_text: 'RESUME',
      job_text: 'JOB',
    });
    const metering = createTestMetering();
    const app = createApp(
      buildDeps({
        llm: new FakeLlm([]),
        runStore,
        careerProfileStore: createInMemoryCareerProfileStore(),
        routing,
        meter: metering.meter,
        usageView: metering.usageView,
        owner: () => 'user-1',
      }),
    );

    const rename = (name: string) =>
      app.request(`/runs/${run.run_id}/name`, {
        method: 'PUT',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ name }),
      });

    await Sentry.startSpan(
      { name: 'PUT /runs/:id/name', forceTransaction: true },
      async () => {
        expect((await rename(SECRET)).status).toBe(200);
        /* And the refused path, where a name could escape by way of a
           validation error carrying the text that failed. */
        expect((await rename(`${SECRET} ${'x'.repeat(80)}`)).status).toBe(400);
      },
    );
    await Sentry.flush(2000);

    // The write IS recorded — this is not passing because nothing was traced.
    expect(captured.some((s) => s.name === 'firestore runs.update')).toBe(true);
    expect(JSON.stringify(captured)).not.toContain(SECRET);
    expect(JSON.stringify(errors)).not.toContain(SECRET);
  });

  it('records a posting read without the posting', async () => {
    /*
     * A posting is free text the candidate pasted, and a real one names a
     * recruiter and carries their email address — third-party personal data the
     * candidate did not author. The read is owner-scoped; this asserts the other
     * half, that no part of the posting reaches a span on the way back.
     */
    const SECRET = 'zzsecretpostingtextzz';
    const runStore = traceStore('runs', createInMemoryRunStore());
    const run = await runStore.create({
      owner_id: 'user-1',
      resume_text: 'RESUME',
      job_text: `We need a ${SECRET} engineer.`,
    });
    const metering = createTestMetering();
    const app = createApp(
      buildDeps({
        llm: new FakeLlm([]),
        runStore,
        careerProfileStore: createInMemoryCareerProfileStore(),
        routing,
        meter: metering.meter,
        usageView: metering.usageView,
        owner: () => 'user-1',
      }),
    );

    await Sentry.startSpan(
      { name: 'GET /runs/:id/job', forceTransaction: true },
      async () => {
        const res = await app.request(`/runs/${run.run_id}/job`);
        expect(res.status).toBe(200);
        // The posting really did come back — this is not passing on a 404.
        expect(await res.text()).toContain(SECRET);
      },
    );
    await Sentry.flush(2000);

    // The read IS recorded, so the absence below is not an untraced request.
    expect(captured.some((s) => s.name === 'firestore runs.get')).toBe(true);
    expect(JSON.stringify(captured)).not.toContain(SECRET);
    expect(JSON.stringify(errors)).not.toContain(SECRET);
  });

  it('records an import without the résumé', async () => {
    /*
     * A résumé is the densest personal data the product holds, and an import
     * puts a whole one through a model call. The span may say what happened and
     * how much of it; it may not say who the candidate worked for.
     */
    const NAME = 'Zzsecretcandidatezz';
    const EMPLOYER = 'Zzsecretemployerzz';
    const runStore = traceStore('runs', createInMemoryRunStore());
    const metering = createTestMetering();
    const resume = {
      ...sampleTailored.resume_object,
      name: NAME,
      experience: [
        { ...sampleTailored.resume_object.experience[0], company: EMPLOYER },
      ],
    };
    const app = createApp(
      buildDeps({
        llm: new FakeLlm([resume]),
        runStore,
        careerProfileStore: createInMemoryCareerProfileStore(),
        routing,
        meter: metering.meter,
        usageView: metering.usageView,
        owner: () => 'user-1',
      }),
    );

    await Sentry.startSpan(
      { name: 'POST /runs/import', forceTransaction: true },
      async () => {
        const res = await app.request('/runs/import', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            resume_text: `${NAME} worked at ${EMPLOYER}`,
          }),
        });
        expect(res.status).toBe(201);
      },
    );
    await Sentry.flush(2000);

    // The work IS traced — this is not passing because nothing was recorded.
    expect(captured.some((s) => s.name === 'profile_structurer')).toBe(true);
    expect(JSON.stringify(captured)).not.toContain(NAME);
    expect(JSON.stringify(captured)).not.toContain(EMPLOYER);
    expect(JSON.stringify(errors)).not.toContain(NAME);
  });

  it('records application work without its content', async () => {
    const SECRET = {
      title: 'zzsecrettitlezz',
      company: 'zzsecretcompanyzz',
      posting: 'zzsecretpostingzz',
      note: 'zzsecretnotezz',
      tag: 'zzsecrettagzz',
      prep: 'zzsecretprepzz',
      reflection: 'zzsecretreflectionzz',
      round: 'zzsecretroundzz',
      place: 'zzsecretplacezz',
      meeting: 'https://meet.example.com/zzsecretmeetingzz',
      reminder: 'zzsecretreminderzz',
    };
    const metering = createTestMetering();
    const app = createApp(
      buildDeps({
        llm: new FakeLlm([]),
        applicationStore: traceStore(
          'applications',
          createInMemoryApplicationStore(),
        ),
        interviewRoundStore: traceStore(
          'interview_rounds',
          createInMemoryInterviewRoundStore(),
        ),
        reminderStore: traceStore('reminders', createInMemoryReminderStore()),
        routing,
        meter: metering.meter,
        usageView: metering.usageView,
        owner: () => 'user-1',
      }),
    );
    const send = (method: string, path: string, body: unknown) =>
      app.request(path, {
        method,
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body),
      });

    await Sentry.startSpan(
      { name: 'applications', forceTransaction: true },
      async () => {
        const created = await send('POST', '/applications', {
          title: SECRET.title,
          company: SECRET.company,
          posting_text: SECRET.posting,
          tags: [SECRET.tag],
          compensation: { currency: 'EUR', period: 'year', asked: 987_654 },
        });
        const { id } = (await created.json()) as { id: string };
        await send('PUT', `/applications/${id}/stage`, { stage: 'applied' });
        await send('POST', `/applications/${id}/notes`, { text: SECRET.note });
        const scheduled = await send('POST', `/applications/${id}/interviews`, {
          kind: 'technical',
          title: SECRET.round,
          starts_at: '2026-10-20T15:00:00.000Z',
          time_zone: 'America/Chicago',
          location: SECRET.place,
          meeting_url: SECRET.meeting,
          prep_notes: SECRET.prep,
        });
        const round = (await scheduled.json()) as { id: string };
        await app.request(`/interviews/${round.id}`, {
          method: 'PATCH',
          headers: { 'content-type': 'application/json', 'if-match': '"v1"' },
          body: JSON.stringify({
            status: 'completed',
            reflection: SECRET.reflection,
          }),
        });
        await send('POST', '/reminders', {
          title: SECRET.reminder,
          application_id: id,
          due: { date: '2026-10-20' },
        });
        await app.request(
          '/schedule?from=2026-10-01T00:00:00.000Z&to=2026-11-01T00:00:00.000Z',
        );
        await app.request('/up-next?tz=UTC');
        // The refused path: a validation error must not carry the input.
        await send('POST', '/applications', {
          title: SECRET.title,
          company: SECRET.company,
          posting_url: `javascript:${SECRET.note}`,
        });
      },
    );
    await Sentry.flush(2000);

    expect(
      captured.some((s) => s.name === 'firestore applications.mutate'),
    ).toBe(true);
    expect(
      captured.some((s) => s.name === 'firestore interview_rounds.update'),
    ).toBe(true);
    expect(captured.some((s) => s.name === 'firestore reminders.create')).toBe(
      true,
    );
    const recorded = JSON.stringify(captured) + JSON.stringify(errors);
    for (const value of Object.values(SECRET)) {
      expect(recorded).not.toContain(value);
    }
    expect(recorded).not.toContain('987654');
  });

  it('truncates a long string attribute rather than transmitting it', async () => {
    const resume = 'x'.repeat(5000);

    await Sentry.startSpan(
      { name: 'bound-check', forceTransaction: true },
      async () => {
        await sentryTracer.span('writer', {}, async (span) => {
          span.setAttributes({ 'cvgs.oops': resume });
          return undefined;
        });
      },
    );
    await Sentry.flush(2000);

    const writer = captured.find((s) => s.name === 'writer');
    const recorded = String(writer?.data['cvgs.oops'] ?? '');
    // Recorded, but bounded — the attribute channel is too narrow to post a
    // document through even when someone passes one.
    expect(recorded.length).toBeGreaterThan(0);
    expect(recorded.length).toBeLessThan(500);
    expect(resume.length).toBeGreaterThan(recorded.length);
  });
});
