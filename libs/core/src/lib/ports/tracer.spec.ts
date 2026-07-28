import { describe, expect, it } from 'vitest';
import { noopTracer, SPAN_ATTRIBUTE_MAX_LENGTH } from './tracer.js';

describe('noopTracer', () => {
  it('returns what the wrapped work returned', async () => {
    const out = await noopTracer.span('job_analyst', { 'cvgs.node': 'x' }, () =>
      Promise.resolve({ ok: 1 }),
    );
    expect(out).toEqual({ ok: 1 });
  });

  it('re-raises what the wrapped work threw, unchanged', async () => {
    const boom = new Error('provider refused');
    await expect(
      noopTracer.span('writer', {}, () => Promise.reject(boom)),
    ).rejects.toBe(boom);
  });

  it('accepts attribute writes without recording anything', async () => {
    await expect(
      noopTracer.span('writer', {}, async (span) => {
        span.setAttributes({ 'cvgs.llm.attempts': 3 });
        return 'done';
      }),
    ).resolves.toBe('done');
  });

  it('publishes a bound implementations apply to string attributes', () => {
    // The cap is part of the contract, not an implementation detail: it is what
    // makes it impossible to post a resume through an attribute.
    expect(SPAN_ATTRIBUTE_MAX_LENGTH).toBeLessThanOrEqual(500);
  });
});
