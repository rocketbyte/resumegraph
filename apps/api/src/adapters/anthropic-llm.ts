import { ChatAnthropic } from '@langchain/anthropic';
import {
  LlmIncompleteOutputError,
  ValidationError,
  type LlmCallOptions,
  type LlmMessage,
  type LlmPort,
  type LlmResult,
} from '@cvgs/core';
import type { z } from 'zod';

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
 * Render the conversation, marking a prompt-cache breakpoint on the LAST content
 * block.
 *
 * The breakpoint deliberately does NOT go on the system block. Render order is
 * `tools → system → messages`, so a system breakpoint caches only tools+system;
 * marking the final block covers the whole request prefix (~4.1k tokens on the
 * writer, ~3.4k on the gap analyst). Sonnet 5 and Opus 4.8 cache from 1,024
 * tokens, so both clear it. `job_analyst` (~1.6k) runs on Haiku 4.5, whose
 * minimum is 4,096, and simply will not cache — an uncached prefix is not
 * charged a write premium, so the marker is set unconditionally rather than
 * special-cased per node.
 *
 * TTL is left at the ephemeral default (5 minutes), not `1h`: the reuse this
 * targets is repair attempts seconds apart, and the prefix contains resume text
 * (PII) that should not sit provider-side longer than the mechanism needs.
 */
function toBlockMessages(messages: LlmMessage[]): BlockMessage[] {
  const out: BlockMessage[] = messages.map((m) => {
    const block: BlockMessage['content'][number] = {
      type: 'text',
      text: m.content,
    };
    // A caller-declared stable-prefix boundary (e.g. after the resume, which one
    // candidate reuses across postings) gets its own breakpoint, so a later run
    // reads that prefix instead of re-paying for it.
    if (m.cacheBreakpoint) block.cache_control = { type: 'ephemeral' };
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

/** LangChain reports `input_tokens` as the TOTAL prompt; cached tokens are inside it. */
interface UsageMetadata {
  input_tokens?: number;
  output_tokens?: number;
  input_token_details?: { cache_read?: number; cache_creation?: number };
}

/** The provider's message, as `includeRaw` hands it back. */
interface RawMessage {
  content?: string | { type?: string; text?: string }[];
  response_metadata?: { stop_reason?: string | null };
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

/**
 * The `LlmPort` implemented with Anthropic (via `@langchain/anthropic`). This is
 * the ONLY place the LLM SDK is imported — `libs/agents`/`libs/core` stay
 * provider-agnostic. Returns output validated against the caller's schema
 * (throwing `ValidationError` carrying the rejected value, so the pipeline's
 * repair loop can re-prompt with it), reports token usage split by cache
 * disposition, and forwards streamed text deltas to `onDelta` when streaming.
 */
export function createAnthropicLlm(apiKey?: string): LlmPort {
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
        maxTokens: opts.maxTokens ?? 8000,
        /*
         * Set, never left to the model's default: Sonnet 5 thinks unless told
         * otherwise and Haiku 4.5 does not, so a tier swapped through env would
         * decide on its own whether a node pays for reasoning tokens. Off is what
         * these calls ran with while structured output was a forced tool call,
         * which cannot be combined with thinking.
         */
        thinking: { type: 'disabled' },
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
      const { raw } = (await structured.invoke(input)) as { raw: RawMessage };
      const stopReason = raw.response_metadata?.stop_reason;
      if (stopReason === 'max_tokens' || stopReason === 'refusal') {
        throw new LlmIncompleteOutputError(stopReason);
      }
      const output = parseOutput(raw);
      const meta = raw.usage_metadata;
      const cacheRead = meta?.input_token_details?.cache_read ?? 0;
      const cacheWrite = meta?.input_token_details?.cache_creation ?? 0;

      // Only a genuine schema mismatch is a ValidationError (repair candidate).
      const result = schema.safeParse(output);
      if (!result.success) {
        if (
          process.env['CVGS_STORE'] === 'memory' ||
          process.env['CVGS_AUTH'] === 'dev'
        ) {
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
        );
      }

      return {
        value: result.data,
        usage: {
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
        },
      };
    },
  };
}
