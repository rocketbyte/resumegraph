import { vi } from 'vitest';
import { z } from 'zod';
import {
  LlmIncompleteOutputError,
  ModelBusyError,
  ValidationError,
} from '@resumegraph/core';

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

const { invokeSpy, setResponse, constructed, structuredOptions } = vi.hoisted(
  () => {
    let response: unknown = null;
    return {
      invokeSpy: vi.fn(async (_input: unknown) => response),
      setResponse: (r: unknown) => {
        response = r;
      },
      constructed: [] as Record<string, unknown>[],
      structuredOptions: [] as Record<string, unknown>[],
    };
  },
);

/** The messages captured by the nth `invoke` call. */
const sentMessages = (n = 0): SentMessage[] =>
  invokeSpy.mock.calls[n][0] as SentMessage[];

vi.mock('@langchain/anthropic', () => ({
  ChatAnthropic: class {
    constructor(fields: Record<string, unknown>) {
      constructed.push(fields);
    }
    withStructuredOutput(_schema: unknown, options: Record<string, unknown>) {
      structuredOptions.push(options);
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

/**
 * The provider's message as `includeRaw` returns it: the JSON document as text.
 * LangChain's own `parsed` is `null` whenever its Zod check fails, which is why
 * the adapter reads the text instead — so the stub sets `parsed: null` too.
 */
const message = (
  value: unknown,
  meta: Record<string, unknown> = {},
  stopReason = 'end_turn',
) => ({
  raw: {
    content: [{ type: 'text', text: JSON.stringify(value) }],
    response_metadata: { stop_reason: stopReason },
    usage_metadata: usageMetadata(meta),
  },
  parsed: null,
});

const call = async (response: unknown = message({ ok: true })) => {
  setResponse(response);
  const { createAnthropicLlm } = await import('./anthropic-llm.js');
  return createAnthropicLlm('test-key').structured(
    Schema,
    [
      { role: 'system', content: 'SYSTEM' },
      { role: 'user', content: 'USER' },
    ],
    { model: 'claude-haiku-5-5', thinking: 'off', effort: 'medium' },
  );
};

beforeEach(() => {
  invokeSpy.mockClear();
  constructed.length = 0;
  structuredOptions.length = 0;
});

describe('request shape', () => {
  it('asks for schema-constrained output rather than a forced tool call', async () => {
    await call();
    expect(structuredOptions[0]).toMatchObject({
      method: 'jsonSchema',
      includeRaw: true,
    });
  });

  it('states whether the model reasons, and how hard it works', async () => {
    await call();
    expect(constructed[0]).toMatchObject({
      thinking: { type: 'disabled' },
      outputConfig: { effort: 'medium' },
    });
  });
});

describe('prompt cache breakpoints', () => {
  it('marks the system block, shared by every user, and nothing else', async () => {
    await call();

    const sent = sentMessages();

    // The system block carries the system prompt and the schema, the same for
    // every candidate. Marking more is paid for on every call, so a step asks.
    expect(sent[0].role).toBe('system');
    expect(sent[0].content[0].cache_control).toEqual({ type: 'ephemeral' });
    expect(sent.at(-1)?.content.at(-1)?.cache_control).toBeUndefined();
  });

  it('also marks a caller-declared stable-prefix boundary', async () => {
    setResponse(message({ ok: true }));
    const { createAnthropicLlm } = await import('./anthropic-llm.js');
    await createAnthropicLlm('test-key').structured(
      Schema,
      [
        { role: 'system', content: 'SYSTEM' },
        { role: 'user', content: 'RESUME', cacheBreakpoint: true },
        { role: 'user', content: 'THIS POSTING' },
      ],
      { model: 'claude-sonnet-5', thinking: 'off' },
    );

    const marked = sentMessages().map((m) => m.content[0].cache_control);
    expect(marked).toEqual([
      { type: 'ephemeral' },
      { type: 'ephemeral' },
      undefined,
    ]);
  });
});

describe('streaming', () => {
  it('hands on text while the answer is still being written', async () => {
    let finish = () => undefined as void;
    invokeSpy.mockImplementationOnce(async (...args: unknown[]) => {
      const { callbacks } = args[1] as {
        callbacks: { handleLLMNewToken: (text: string) => void }[];
      };
      callbacks[0].handleLLMNewToken('{"ok":');
      await new Promise<void>((resolve) => (finish = resolve));
      callbacks[0].handleLLMNewToken('true}');
      return message({ ok: true });
    });
    const { createAnthropicLlm } = await import('./anthropic-llm.js');
    const received: string[] = [];
    const answer = createAnthropicLlm('test-key').structured(
      Schema,
      [{ role: 'user', content: 'USER' }],
      {
        model: 'claude-haiku-5-5',
        thinking: 'off',
        stream: true,
        onDelta: (text) => received.push(text),
      },
    );

    await vi.waitFor(() => expect(received).toEqual(['{"ok":']));
    finish();
    expect((await answer).value).toEqual({ ok: true });
    expect(received.join('')).toBe('{"ok":true}');
  });
});

describe('usage reporting', () => {
  it('reports full-price input separately from cached tokens', async () => {
    const { usage } = await call(
      message(
        { ok: true },
        { input_token_details: { cache_read: 4200, cache_creation: 0 } },
      ),
    );

    // Reading LangChain's input_tokens as-is would report 5000 full-price
    // tokens on a call that actually paid for 800 — a cache hit would be
    // invisible in cost attribution.
    expect(usage.inputTokens).toBe(800);
    expect(usage.cacheReadTokens).toBe(4200);
    expect(usage.outputTokens).toBe(700);
  });

  it('never reports negative input tokens', async () => {
    const { usage } = await call(
      message(
        { ok: true },
        {
          input_tokens: 100,
          input_token_details: { cache_read: 4200, cache_creation: 0 },
        },
      ),
    );
    expect(usage.inputTokens).toBe(0);
  });
});

describe('validation failures feed the repair loop', () => {
  it("carries the rejected output on the error, not LangChain's null", async () => {
    const rejected = { ok: 'yes' };
    const error = await call(message(rejected)).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ValidationError);
    expect((error as ValidationError).output).toEqual(rejected);
    expect((error as ValidationError).issues.length).toBeGreaterThan(0);
    expect((error as ValidationError).usage?.outputTokens).toBe(700);
  });

  it('carries text that is not JSON as-is', async () => {
    const error = await call({
      raw: {
        content: 'not json',
        response_metadata: { stop_reason: 'end_turn' },
        usage_metadata: usageMetadata(),
      },
      parsed: null,
    }).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ValidationError);
    expect((error as ValidationError).output).toBe('not json');
  });
});

describe('an answer the provider says does not match the schema', () => {
  it('is discarded and counts as a rejected attempt', async () => {
    const error = await call(
      message({ ok: true }, {}, 'schema_enforcement_failed'),
    ).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ValidationError);
    expect((error as ValidationError).output).toBeUndefined();
    expect((error as ValidationError).usage?.outputTokens).toBe(700);
  });
});

describe('an incomplete response is not a repair candidate', () => {
  it.each(['max_tokens', 'refusal'] as const)(
    'raises a typed error when the provider stopped for %s',
    async (stopReason) => {
      const error = await call(message({ ok: true }, {}, stopReason)).catch(
        (e: unknown) => e,
      );
      expect(error).toBeInstanceOf(LlmIncompleteOutputError);
      expect(error).not.toBeInstanceOf(ValidationError);
      expect((error as LlmIncompleteOutputError).stopReason).toBe(stopReason);
      // Billed all the same.
      expect((error as LlmIncompleteOutputError).usage?.outputTokens).toBe(700);

      // LangChain names the reason differently when the answer was streamed.
      const streamed = message({ ok: true });
      Object.assign(streamed.raw, {
        response_metadata: { finish_reason: stopReason },
      });
      await expect(call(streamed)).rejects.toMatchObject({ stopReason });
    },
  );
});

describe('a provider at capacity is busy, not broken', () => {
  it('sets its retry count rather than inheriting one', async () => {
    await call();
    expect(constructed[0]?.['maxRetries']).toBe(2);
  });

  it.each([429, 503, 529])(
    'raises ModelBusyError when the provider still answers %s',
    async (status) => {
      invokeSpy.mockRejectedValueOnce(
        Object.assign(new Error('overloaded'), { status }),
      );
      const error = await call().catch((e: unknown) => e);
      expect(error).toBeInstanceOf(ModelBusyError);
      expect((error as ModelBusyError).providerStatus).toBe(status);
    },
  );

  it('passes any other failure through unchanged', async () => {
    const auth = Object.assign(new Error('bad key'), { status: 401 });
    invokeSpy.mockRejectedValueOnce(auth);
    await expect(call()).rejects.toBe(auth);
  });
});
