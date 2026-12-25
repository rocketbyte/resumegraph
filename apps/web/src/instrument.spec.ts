import { describe, expect, it } from 'vitest';
import { scrubEvent, tracePropagationTargets } from './instrument.js';

describe('trace propagation targets', () => {
  it('propagates to the API origin only', () => {
    expect(tracePropagationTargets('https://api-abc123-uc.a.run.app')).toEqual([
      'https://api-abc123-uc.a.run.app',
    ]);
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

  it('removes the one-time code from a page-load span named after its address', () => {
    const out = scrubEvent({
      spans: [
        {
          op: 'browser.request',
          description:
            'https://app.example.com/calendar/google/return?code=4%2FSECRET&state=abc',
        },
      ],
    });
    expect(out.spans[0]?.description).toBe(
      'https://app.example.com/calendar/google/return',
    );
  });

  it('fails closed past the depth limit', () => {
    let deep: Record<string, unknown> = { some_field: 'a resume lives here' };
    for (let i = 0; i < 40; i++) deep = { nested: deep };
    expect(JSON.stringify(scrubEvent({ extra: deep }))).not.toContain(
      'a resume lives here',
    );
  });
});
