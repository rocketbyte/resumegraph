import { vi } from 'vitest';
import { z } from 'zod';
import { ValidationError } from '@cvgs/core';

/**
 * Stub `@langchain/anthropic` so these assertions cover the adapter's own
 * behavior — the request shape it builds and the usage it derives — without a
 * network call or an API key.
 */
/** What the adapter hands to LangChain: message-likes with block content. */
type SentMessage = {
  role: string;
  content: { text: string; cache_control?: Record<string, unknown> }[];
};

const { invokeSpy, setResponse } = vi.hoisted(() => {
  let response: unknown = null;
  return {
    invokeSpy: vi.fn(async (_input: unknown) => response),
    setResponse: (r: unknown) => {
      response = r;
    },
  };
});

/** The messages captured by the nth `invoke` call. */
const sentMessages = (n = 0): SentMessage[] =>
  invokeSpy.mock.calls[n][0] as SentMessage[];

vi.mock('@langchain/anthropic', () => ({
  ChatAnthropic: class {
    withStructuredOutput() {
      return { invoke: invokeSpy };
    }
  },
}));

const Schema = z.object({ ok: z.boolean() });

const usageMetadata = (over: Record<string, unknown> = {}) => ({
  // LangChain folds cached tokens INTO input_tokens.
  input_tokens: 5000,
  output_tokens: 700,
  input_token_details: { cache_read: 0, cache_creation: 0 },
  ...over,
});

const call = async (raw: unknown, parsed: unknown = { ok: true }) => {
  setResponse({ raw, parsed });
  const { createAnthropicLlm } = await import('./anthropic-llm.js');
  return createAnthropicLlm('test-key').structured(
    Schema,
    [
      { role: 'system', content: 'SYSTEM' },
      { role: 'user', content: 'USER' },
    ],
    { model: 'claude-opus-4-8' },
  );
};

beforeEach(() => invokeSpy.mockClear());

describe('prompt cache breakpoint', () => {
  it('marks the LAST user content block, not the system block', async () => {
    await call({ usage_metadata: usageMetadata() });

    const sent = sentMessages();

    // A system-block breakpoint would cache only tools+system (~1.4k tokens on
    // the writer), below Opus 4.8's 4,096-token minimum — it would silently
    // cache nothing. The marker must span the whole request prefix.
    expect(sent[0].role).toBe('system');
    expect(sent[0].content[0].cache_control).toBeUndefined();
    expect(sent.at(-1)?.content.at(-1)?.cache_control).toEqual({
      type: 'ephemeral',
    });
  });

  it('also marks a caller-declared stable-prefix boundary', async () => {
    setResponse({ raw: { usage_metadata: usageMetadata() }, parsed: { ok: true } });
    const { createAnthropicLlm } = await import('./anthropic-llm.js');
    await createAnthropicLlm('test-key').structured(
      Schema,
      [
        { role: 'system', content: 'SYSTEM' },
        { role: 'user', content: 'RESUME', cacheBreakpoint: true },
        { role: 'user', content: 'THIS POSTING' },
      ],
      { model: 'claude-sonnet-5' },
    );

    const sent = sentMessages();
    // Two breakpoints: the stable prefix (reused across postings) and the tail
    // (reused by a repair attempt seconds later).
    expect(sent[1].content[0].cache_control).toEqual({ type: 'ephemeral' });
    expect(sent[2].content[0].cache_control).toEqual({ type: 'ephemeral' });
    expect(sent[0].content[0].cache_control).toBeUndefined();
  });

  it('does not request an extended TTL for a prefix holding resume text', async () => {
    await call({ usage_metadata: usageMetadata() });
    const sent = sentMessages();
    expect(sent.at(-1)?.content.at(-1)?.cache_control).not.toHaveProperty('ttl');
  });
});

describe('usage reporting', () => {
  it('reports full-price input separately from cached tokens', async () => {
    const { usage } = await call({
      usage_metadata: usageMetadata({
        input_token_details: { cache_read: 4200, cache_creation: 0 },
      }),
    });

    // Reading LangChain's input_tokens as-is would report 5000 full-price
    // tokens on a call that actually paid for 800 — a cache hit would be
    // invisible in cost attribution.
    expect(usage.inputTokens).toBe(800);
    expect(usage.cacheReadTokens).toBe(4200);
    expect(usage.outputTokens).toBe(700);
  });

  it('never reports negative input tokens', async () => {
    const { usage } = await call({
      usage_metadata: usageMetadata({
        input_tokens: 100,
        input_token_details: { cache_read: 4200, cache_creation: 0 },
      }),
    });
    expect(usage.inputTokens).toBe(0);
  });
});

describe('validation failures feed the repair loop', () => {
  it('carries the rejected output on the error', async () => {
    const rejected = { ok: 'yes' };
    await expect(
      call({ usage_metadata: usageMetadata() }, rejected),
    ).rejects.toMatchObject({ output: rejected });

    setResponse({ raw: { usage_metadata: usageMetadata() }, parsed: rejected });
    const { createAnthropicLlm } = await import('./anthropic-llm.js');
    await createAnthropicLlm('test-key')
      .structured(Schema, [{ role: 'user', content: 'U' }], {
        model: 'claude-opus-4-8',
      })
      .catch((e: unknown) => {
        expect(e).toBeInstanceOf(ValidationError);
        expect((e as ValidationError).issues.length).toBeGreaterThan(0);
      });
  });
});
