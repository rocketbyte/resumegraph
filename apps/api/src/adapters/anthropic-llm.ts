import { ChatAnthropic } from '@langchain/anthropic';
import {
  LlmIncompleteOutputError,
  ModelBusyError,
  ValidationError,
  type LlmCallOptions,
  type LlmMessage,
  type LlmPort,
  type LlmResult,
  type LlmUsage,
} from '@resumegraph/core';
import type { z } from 'zod';
import { isDevRuntime } from '../runtime.js';

/**
 * A LangChain message-like object whose content is a list of content blocks —
 * the block form is required because `cache_control` is a per-block marker and
 * the plain `[role, string]` tuple form has nowhere to carry it.
 */
interface BlockMessage {
  role: 'system' | 'human' | 'ai';
  content: {
    type: 'text';
    text: string;
    cache_control?: { type: 'ephemeral' };
  }[];
}

/**
 * Render the conversation with up to three prompt-cache breakpoints.
 *
 * - **The system block.** Render order is `tools → system → messages`, and the
 *   structured-output schema is part of that stable head, so this entry is the
 *   system prompt plus the schema — identical for every user of a node. It is
 *   most of the request (5.0k of ~5.7k tokens on the writer, 1.7k of ~2.3k on
 *   the gap analyst), and marking it lets one candidate's call read what
 *   another's wrote. Sonnet 5 caches from 1,024 tokens, which every Sonnet
 *   node's head clears; the Haiku 4.5 nodes stay under its 4,096 minimum and
 *   simply do not cache — an uncached prefix is not charged a write premium, so
 *   the marker is set unconditionally rather than special-cased per node.
 * - **A caller-declared stable boundary** (`cacheBreakpoint`, after the resume).
 * - **The last block,** so a repair re-sending the same request reads it all.
 *
 * A write at a breakpoint charges only the tokens after the previous cached
 * one, so an earlier breakpoint never makes a request dearer.
 *
 * TTL is left at the ephemeral default (5 minutes), not `1h`: the later entries
 * contain resume text (PII) that should not sit provider-side longer than the
 * mechanism needs, and the shared head only repays a 1h write (2×) with several
 * calls per node per hour.
 */
function toBlockMessages(messages: LlmMessage[]): BlockMessage[] {
  const out: BlockMessage[] = messages.map((m) => {
    const block: BlockMessage['content'][number] = {
      type: 'text',
      text: m.content,
    };
    if (m.role === 'system' || m.cacheBreakpoint) {
      block.cache_control = { type: 'ephemeral' };
    }
    return {
      role:
        m.role === 'system'
          ? 'system'
          : m.role === 'assistant'
            ? 'ai'
            : 'human',
      content: [block],
    };
  });
  const last = out.at(-1)?.content.at(-1);
  if (last) last.cache_control = { type: 'ephemeral' };
  return out;
}

/**
 * How many times the SDK retries a rate-limited, overloaded or dropped call,
 * with its own backoff, before the failure is ours to report. Set rather than
 * inherited, like `thinking`: a retry is a full-price call when it succeeds and
 * seconds of a held request slot when it does not.
 */
const PROVIDER_MAX_RETRIES = 2;

/** Provider statuses that mean "at capacity", not "your request is wrong". */
const BUSY_STATUSES = new Set([429, 503, 529]);

/**
 * The provider's HTTP status, wherever the SDK or LangChain put it. LangChain
 * also tags a rate limit with its own code when it rewraps the error.
 */
function busyStatus(error: unknown): number | null {
  const e = error as {
    status?: unknown;
    response?: { status?: unknown };
    lc_error_code?: unknown;
  } | null;
  const status = e?.status ?? e?.response?.status;
  if (typeof status === 'number' && BUSY_STATUSES.has(status)) return status;
  if (e?.lc_error_code === 'MODEL_RATE_LIMIT') return 429;
  return null;
}

/** LangChain reports `input_tokens` as the TOTAL prompt; cached tokens are inside it. */
interface UsageMetadata {
  input_tokens?: number;
  output_tokens?: number;
  input_token_details?: { cache_read?: number; cache_creation?: number };
}

/** The provider's message, as `includeRaw` hands it back. */
interface RawMessage {
  content?: string | { type?: string; text?: string }[];
  /** LangChain reports a streamed response's stop reason as `finish_reason` only. */
  response_metadata?: {
    stop_reason?: string | null;
    finish_reason?: string;
  };
  usage_metadata?: UsageMetadata;
}

function textOf(raw: RawMessage): string {
  const { content } = raw;
  if (typeof content === 'string') return content;
  return (content ?? [])
    .map((block) => (block.type === 'text' ? (block.text ?? '') : ''))
    .join('');
}

/**
 * The model's value, parsed here rather than taken from LangChain's `parsed`.
 * LangChain validates with Zod first and replaces a rejected value with `null`,
 * which would hand the repair loop nothing to show the model. Text that is not
 * JSON is returned as-is, so it fails validation and is still what gets echoed.
 */
function parseOutput(raw: RawMessage): unknown {
  const text = textOf(raw);
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

/** What one response cost, whether or not its answer is usable. */
function usageOf(raw: RawMessage, firstTokenMs?: number): LlmUsage {
  const meta = raw.usage_metadata;
  const cacheRead = meta?.input_token_details?.cache_read ?? 0;
  const cacheWrite = meta?.input_token_details?.cache_creation ?? 0;
  return {
    // LangChain folds cached tokens into `input_tokens`; subtract them so
    // `inputTokens` means "billed at full price" and a cache hit is visible
    // rather than looking like an ordinary large prompt.
    inputTokens: Math.max(
      0,
      (meta?.input_tokens ?? 0) - cacheRead - cacheWrite,
    ),
    outputTokens: meta?.output_tokens ?? 0,
    cacheReadTokens: cacheRead,
    cacheWriteTokens: cacheWrite,
    ...(firstTokenMs !== undefined && { firstTokenMs }),
  };
}

/** The settings every product call runs with, for the benchmark to record. */
export const ADAPTER_SETTINGS = {
  maxTokens: 8000,
  thinking: 'off',
  /** Whether the candidate sees text before the answer is complete. */
  streams: false,
} as const;

/** What only the benchmark asks for (`ai-cost-and-speed`, #180). */
export interface AnthropicLlmOptions {
  /**
   * Time the first generated text (`usage.firstTokenMs`). The provider has to
   * stream for it to be observable; the request is otherwise the same, and the
   * answer is still returned whole.
   */
  timeFirstToken?: boolean;
  /**
   * Let the model reason, at this effort. For the benchmark's judge, which runs
   * on a model that cannot answer without reasoning.
   */
  reasoningEffort?: 'low' | 'medium' | 'high';
}

/**
 * The `LlmPort` implemented with Anthropic (via `@langchain/anthropic`). This is
 * the ONLY place the LLM SDK is imported — `libs/agents`/`libs/core` stay
 * provider-agnostic. Returns output validated against the caller's schema
 * (throwing `ValidationError` carrying the rejected value, so the pipeline's
 * repair loop can re-prompt with it), reports token usage split by cache
 * disposition, and forwards streamed text deltas to `onDelta` when streaming.
 */
export function createAnthropicLlm(
  apiKey?: string,
  options: AnthropicLlmOptions = {},
): LlmPort {
  return {
    async structured<T>(
      schema: z.ZodType<T>,
      messages: LlmMessage[],
      opts: LlmCallOptions,
    ): Promise<LlmResult<T>> {
      // NOTE: structured output is NOT streamed. A partial JSON document cannot
      // be validated, so we run the structured call normally and emit a coarse
      // progress ping (below) to keep the writer UX moving.
      // Resolved HERE, not in a default parameter. `buildDeps()` runs at module
      // load, and Cloud Functions v2 loads the module during deploy-time
      // function discovery — when no secret is bound yet. A key captured at
      // construction is captured as `undefined`, the deploy reports success, and
      // every request fails. See `deploy-readiness`.
      const model = new ChatAnthropic({
        model: opts.model,
        apiKey: apiKey ?? process.env['ANTHROPIC_API_KEY'],
        maxTokens: opts.maxTokens ?? ADAPTER_SETTINGS.maxTokens,
        maxRetries: PROVIDER_MAX_RETRIES,
        /*
         * Set, never left to the model's default: Sonnet 5 thinks unless told
         * otherwise and Haiku 4.5 does not, so a tier swapped through env would
         * decide on its own whether a node pays for reasoning tokens. Off is what
         * these calls ran with while structured output was a forced tool call,
         * which cannot be combined with thinking.
         */
        ...(options.reasoningEffort
          ? {
              thinking: { type: 'adaptive' as const },
              outputConfig: { effort: options.reasoningEffort },
            }
          : { thinking: { type: 'disabled' as const } }),
        ...(options.timeFirstToken && { streaming: true }),
        // Only send temperature when explicitly requested — newer Claude models
        // reject it ("`temperature` is deprecated for this model.").
        ...(opts.temperature !== undefined
          ? { temperature: opts.temperature }
          : {}),
      });

      if (opts.stream) opts.onDelta?.('Generating…');

      /*
       * Native structured outputs (`output_config.format`): the response is
       * constrained to the schema, so a malformed shape is prevented instead of
       * repaired at full price. What JSON schema cannot express (`minLength`,
       * `.refine()`) still reaches the model as description text and is still
       * enforced by the Zod check below.
       */
      const structured = model.withStructuredOutput(schema, {
        method: 'jsonSchema',
        includeRaw: true,
      });

      // API/auth/network errors propagate as-is (NOT wrapped as ValidationError,
      // so the repair loop doesn't retry an unrecoverable failure and the real
      // cause — e.g. a bad key or model id — surfaces to the caller/logs).
      // LangChain's `BaseMessageLike` typing is mid-migration: the `{ role,
      // content }` form is the supported runtime shape (and the only one that
      // can carry a per-block `cache_control`), but the exported type currently
      // resolves to the deprecated `{ type, ... }` branch. Cast to the invoke
      // parameter type rather than downgrading to the tuple form, which has
      // nowhere to put the cache breakpoint.
      const input = toBlockMessages(messages) as unknown as Parameters<
        typeof structured.invoke
      >[0];
      let firstTokenMs: number | undefined;
      const startedAt = performance.now();
      const timing = options.timeFirstToken && {
        callbacks: [
          {
            handleLLMNewToken(text: string) {
              if (text)
                firstTokenMs ??= Math.round(performance.now() - startedAt);
            },
          },
        ],
      };
      let raw: RawMessage;
      try {
        ({ raw } = (await (timing
          ? structured.invoke(input, timing)
          : structured.invoke(input))) as { raw: RawMessage });
      } catch (error) {
        /* Still at capacity after the SDK's retries: say busy, so the caller
           answers "try again shortly" instead of "failed". */
        const status = busyStatus(error);
        if (status !== null) throw new ModelBusyError(status);
        throw error;
      }
      const usage = usageOf(raw, firstTokenMs);
      const stopReason =
        raw.response_metadata?.stop_reason ??
        raw.response_metadata?.finish_reason;
      if (stopReason === 'max_tokens' || stopReason === 'refusal') {
        throw new LlmIncompleteOutputError(stopReason, usage);
      }
      const output = parseOutput(raw);

      // Only a genuine schema mismatch is a ValidationError (repair candidate).
      const result = schema.safeParse(output);
      if (!result.success) {
        if (isDevRuntime()) {
          console.error(
            '[anthropic] output did not match schema:',
            result.error.issues
              .slice(0, 8)
              .map((i) => `${i.path.join('.') || '(root)'}: ${i.message}`),
          );
        }
        throw new ValidationError(
          'LLM output failed schema validation',
          result.error.issues,
          output,
          usage,
        );
      }

      return { value: result.data, usage };
    },
  };
}

/**
 * Count text with one model's tokenizer. Free, and only for the benchmark: two
 * models count the same words differently, so comparing them needs one ruler.
 */
export function createTokenCounter(
  model: string,
  apiKey?: string,
): (text: string) => Promise<number> {
  const key = apiKey ?? process.env['ANTHROPIC_API_KEY'];
  const client = new ChatAnthropic({ model, apiKey: key }).createClient({
    apiKey: key,
  });
  return async (text) =>
    (
      await client.messages.countTokens({
        model,
        messages: [{ role: 'user', content: text }],
      })
    ).input_tokens;
}
