import { describe, expect, it } from 'vitest';
import {
  browserSampleRate,
  scrubEvent,
  tracePropagationTargets,
} from './instrument.js';

describe('trace propagation targets', () => {
  it('propagates to the API origin only', () => {
    expect(tracePropagationTargets('https://api-abc123-uc.a.run.app')).toEqual([
      'https://api-abc123-uc.a.run.app',
    ]);
  });

  it('reduces a base URL with a path to its origin', () => {
    expect(tracePropagationTargets('https://api.example.com/v1/')).toEqual([
      'https://api.example.com',
    ]);
  });

  it('propagates nowhere when no API base is configured', () => {
    // Better to lose the trace link than to attach our trace context to every
    // third party the page happens to call.
    expect(tracePropagationTargets(undefined)).toEqual([]);
    expect(tracePropagationTargets('')).toEqual([]);
  });

  it('never targets a third party', () => {
    const targets = tracePropagationTargets('https://api.example.com');
    for (const other of [
      'https://firebaseio.com',
      'https://api.anthropic.com',
      'https://sentry.io',
    ]) {
      expect(targets).not.toContain(other);
    }
  });
});

describe('browser trace sampling', () => {
  it('samples production down, and everything else fully', () => {
    expect(browserSampleRate('production', undefined)).toBe(0.1);
    // A preview or a local run is debugging: few requests, and a missing trace
    // is the whole problem.
    expect(browserSampleRate('development', undefined)).toBe(1);
    expect(browserSampleRate(undefined, undefined)).toBe(1);
  });

  it('lets an explicit rate win over the environment default', () => {
    expect(browserSampleRate('production', '0.5')).toBe(0.5);
    expect(browserSampleRate('production', '0')).toBe(0);
    expect(browserSampleRate('development', '0.25')).toBe(0.25);
  });

  it('ignores an unset or unparseable override rather than sampling nothing', () => {
    // CI writes the key unconditionally, so an unset repo variable arrives as
    // the empty string. `Number('')` is 0 — which would silently disable
    // tracing entirely.
    expect(browserSampleRate('production', '')).toBe(0.1);
    expect(browserSampleRate('production', 'half')).toBe(0.1);
  });
});

describe('the outgoing-event scrubber', () => {
  it('removes personal data wherever it appears', () => {
    const out = scrubEvent({
      extra: {
        resume_text: 'Ada Lovelace, SRE',
        nested: { answers: ['I ran three VPCs'] },
        contact: [{ email: 'ada@example.com' }],
      },
      tags: { run_id: 'keep-me' },
    }) as { tags: { run_id: string } };

    const serialized = JSON.stringify(out);
    expect(serialized).not.toContain('Ada Lovelace');
    expect(serialized).not.toContain('ada@example.com');
    expect(serialized).not.toContain('I ran three VPCs');
    expect(out.tags.run_id).toBe('keep-me');
  });

  it('fails closed past the depth limit', () => {
    let deep: Record<string, unknown> = { some_field: 'a resume lives here' };
    for (let i = 0; i < 40; i++) deep = { nested: deep };
    expect(JSON.stringify(scrubEvent({ extra: deep }))).not.toContain(
      'a resume lives here',
    );
  });
});
