import { createApp } from './app.js';
import type { RunsDeps } from './composition.js';
import {
  scrubEvent,
  SENTRY_INTEGRATIONS,
  tracesSampler,
  READ_SAMPLE_RATE,
} from './instrument.js';
import { sentryTracer, traceStore } from './telemetry.js';

describe('trace-context CORS headers', () => {
  /**
   * The single highest-risk line in this change. `sentry-trace` and `baggage`
   * are not CORS-safelisted, so the browser preflights every API call once it
   * starts propagating them. If they are not allowed here, the failure is not a
   * missing trace — it is that the app stops working entirely.
   */
  it('allows the browser to send sentry-trace and baggage', async () => {
    const res = await createApp({} as RunsDeps).request('/runs', {
      method: 'OPTIONS',
      headers: {
        origin: 'http://localhost:4200',
        'access-control-request-method': 'POST',
        'access-control-request-headers': 'content-type,sentry-trace,baggage',
      },
    });

    const allowed = (res.headers.get('access-control-allow-headers') ?? '')
      .toLowerCase()
      .split(',')
      .map((h) => h.trim());
    expect(allowed).toContain('sentry-trace');
    expect(allowed).toContain('baggage');
    // The headers the app already depended on must survive the addition.
    expect(allowed).toContain('authorization');
    expect(allowed).toContain('content-type');
  });
});

describe('trace sampling', () => {
  /**
   * A flat rate is the wrong instrument here. The requests worth tracing are the
   * rare, slow, billable ones; the requests worth discarding are the cheap reads
   * the app makes constantly. Sampling both at 10% keeps the noise and throws
   * away the signal.
   */
  it('always traces the billable requests, whatever the rate', () => {
    for (const name of [
      'POST /runs',
      'POST /runs/8f2c-4a11/answers',
      'POST /runs/8f2c-4a11/cover-letter',
      'POST /intake/resume',
      'POST /intake/job',
    ]) {
      expect(tracesSampler({ name })).toBe(1);
    }
  });

  it('does NOT override an incoming sampling decision, even for a run', () => {
    /*
     * Sentry's guidance: overriding the parent decision breaks distributed
     * traces. The harm is not only cosmetic — Sentry extrapolates aggregate
     * metrics from the sample rate, so forcing 100% onto a trace whose parent
     * declared 10% corrupts the token and cost aggregates this exists to
     * produce. An earlier version of this sampler did exactly that.
     */
    expect(
      tracesSampler({
        name: 'POST /runs/abc/answers',
        inheritOrSampleWith: (fallback) => {
          expect(fallback).toBe(1); // the route still chooses the fallback
          return 0; // ...but the incoming decision wins
        },
      }),
    ).toBe(0);
  });

  it('uses the route rate as the fallback when no decision is inbound', () => {
    // The common case for a run: the interview takes minutes, so the browser's
    // idle transaction has closed and there is no parent decision to inherit.
    expect(
      tracesSampler({
        name: 'POST /runs/abc/answers',
        inheritOrSampleWith: (fallback) => fallback,
      }),
    ).toBe(1);
    expect(
      tracesSampler({
        name: 'GET /me',
        inheritOrSampleWith: (fallback) => fallback,
      }),
    ).toBe(READ_SAMPLE_RATE);
  });

  it('honours the browser decision for everything else, so a trace stays whole', () => {
    expect(tracesSampler({ name: 'GET /runs', parentSampled: true })).toBe(
      true,
    );
    expect(tracesSampler({ name: 'GET /runs', parentSampled: false })).toBe(
      false,
    );
  });

  it('falls back to the configured rate for cheap reads with no parent', () => {
    expect(tracesSampler({ name: 'GET /me' })).toBe(READ_SAMPLE_RATE);
    expect(tracesSampler({ name: 'GET /usage' })).toBe(READ_SAMPLE_RATE);
  });

  it('does not mistake a read of the runs collection for a run', () => {
    // `GET /runs` is the library listing — cheap, frequent, and not billable.
    expect(tracesSampler({ name: 'GET /runs' })).toBe(READ_SAMPLE_RATE);
    expect(tracesSampler({ name: 'GET /runs/abc' })).toBe(READ_SAMPLE_RATE);
  });

  it('defaults to full sampling outside production', () => {
    // Tests run with no CVGS_SENTRY_ENVIRONMENT, i.e. `development`, where a
    // missing trace is the whole problem and the volume is a handful of requests.
    expect(READ_SAMPLE_RATE).toBe(1);
  });

  it('still traces a read the browser sampled in, so a session is not full of holes', () => {
    // Reads are 0% in production, but that is a rate, not a veto: when the SPA
    // recorded the trace, the server half must be there or the end-to-end view
    // is a browser span pointing at nothing.
    expect(tracesSampler({ name: 'GET /runs', parentSampled: true })).toBe(
      true,
    );
  });
});

describe('the integration allowlist', () => {
  /**
   * The Node SDK enables 43 integrations by default, almost all of them
   * OpenTelemetry hooks waiting for frameworks and databases this app does not
   * use. Each one is paid for on every cold start of a function whose cost model
   * is scaling to zero and starting again.
   *
   * This asserts the allowlist stays an allowlist. It is a set of strings, which
   * is exactly the kind of thing that grows back by accident.
   */
  it('admits nothing for a framework or database this app does not use', () => {
    const unused = [
      'Express',
      'Fastify',
      'Koa',
      'Hapi',
      'Connect',
      'Mongo',
      'Mongoose',
      'Mysql',
      'Mysql2',
      'Postgres',
      'PostgresJs',
      'Prisma',
      'Redis',
      'Kafka',
      'Amqplib',
      'Graphql',
      'Tedious',
      'GenericPool',
      'LruMemoizer',
      'VercelAI',
      'OpenAI',
      'Google_GenAI',
      // Reached via `@langchain/anthropic`; `langChainIntegration` already
      // traces it and skips the provider to avoid double-counting.
      'Anthropic_AI',
      // Patches `@firebase/firestore`, the BROWSER SDK. The server talks to
      // `firebase-admin`, which this does not touch.
      'Firebase',
    ];
    for (const name of unused) {
      expect(SENTRY_INTEGRATIONS.has(name)).toBe(false);
    }
  });

  it('refuses the two that are worse than merely unused', () => {
    // LocalVariables attaches in-scope variable values to exception frames. Here
    // the in-scope variables are the resume, the posting, and the answers.
    expect(SENTRY_INTEGRATIONS.has('LocalVariables')).toBe(false);
    expect(SENTRY_INTEGRATIONS.has('LocalVariablesAsync')).toBe(false);
    // Modules stamps the full dependency list onto every event.
    expect(SENTRY_INTEGRATIONS.has('Modules')).toBe(false);
  });

  it('keeps what the failure and cost signals actually need', () => {
    for (const name of [
      'NodeFetch',
      'LinkedErrors',
      'OnUncaughtException',
      'OnUnhandledRejection',
      'ContextLines',
    ]) {
      expect(SENTRY_INTEGRATIONS.has(name)).toBe(true);
    }
  });
});

describe('traceStore', () => {
  const store = {
    async get(id: string) {
      return { id };
    },
    async list() {
      return [1, 2, 3];
    },
    async fail() {
      throw new Error('firestore unavailable');
    },
    notAFunction: 'kept',
  };

  it('returns exactly what the wrapped method returned', async () => {
    await expect(traceStore('runs', store).get('abc')).resolves.toEqual({
      id: 'abc',
    });
    await expect(traceStore('runs', store).list()).resolves.toEqual([1, 2, 3]);
  });

  it('re-raises the wrapped error unchanged, adding no failure mode', async () => {
    await expect(traceStore('runs', store).fail()).rejects.toThrow(
      'firestore unavailable',
    );
  });

  it('passes non-function members through untouched', () => {
    expect(traceStore('runs', store).notAFunction).toBe('kept');
  });

  it('works with no Sentry client initialized', async () => {
    // Tests run with no DSN. The wrapper must be a plain call, not a second,
    // untested code path.
    await expect(traceStore('runs', store).get('x')).resolves.toEqual({
      id: 'x',
    });
  });
});

describe('sentryTracer', () => {
  it('is transparent to results and to errors', async () => {
    await expect(
      sentryTracer.span('writer', { 'cvgs.node': 'writer' }, async () => 42),
    ).resolves.toBe(42);

    const boom = new Error('provider refused');
    await expect(
      sentryTracer.span('writer', {}, () => Promise.reject(boom)),
    ).rejects.toBe(boom);
  });

  it('accepts attribute writes mid-span', async () => {
    await expect(
      sentryTracer.span('writer', {}, async (span) => {
        span.setAttributes({ 'cvgs.llm.attempts': 2, 'cvgs.skip': undefined });
        return 'ok';
      }),
    ).resolves.toBe('ok');
  });
});

describe('the outgoing-event scrubber', () => {
  it('removes personal-data fields wherever they appear', () => {
    const event = {
      type: undefined,
      extra: {
        resume_text: 'Ada Lovelace, Site Reliability Engineer',
        nested: { answers: ['I ran three VPCs'], job_text: 'JD' },
        list: [{ email: 'ada@example.com' }],
      },
      tags: { run_id: 'keep-me' },
    };

    const out = scrubEvent(event) as typeof event;

    const serialized = JSON.stringify(out);
    expect(serialized).not.toContain('Ada Lovelace');
    expect(serialized).not.toContain('ada@example.com');
    expect(serialized).not.toContain('I ran three VPCs');
    expect(serialized).not.toContain('JD');
    // Non-personal context is what makes a report useful; it must survive.
    expect(out.tags.run_id).toBe('keep-me');
  });

  it('redacts identifying and authenticating request headers', () => {
    const out = scrubEvent({
      type: undefined,
      request: {
        url: 'https://api.example/runs/abc',
        headers: {
          Authorization: 'Bearer real-token',
          'x-owner-id': 'uid-123',
          'content-type': 'application/json',
        },
      },
    }) as { request: { headers: Record<string, string>; url: string } };

    expect(out.request.headers['Authorization']).toBe('[redacted]');
    expect(out.request.headers['x-owner-id']).toBe('[redacted]');
    // The route is the diagnostic value; it stays.
    expect(out.request.headers['content-type']).toBe('application/json');
    expect(out.request.url).toContain('/runs/');
  });

  it('fails closed past the depth limit rather than shipping the subtree', () => {
    let deep: Record<string, unknown> = { some_field: 'a resume lives here' };
    for (let i = 0; i < 40; i++) deep = { nested: deep };

    const out = scrubEvent({ type: undefined, extra: deep });

    // The recursion guard must not become the leak: nothing below the limit is
    // transmitted, whether or not its key happens to be on the known list.
    expect(JSON.stringify(out)).not.toContain('a resume lives here');
  });
});
