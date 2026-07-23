import { ChatAnthropic } from '@langchain/anthropic';
import {
  ValidationError,
  type LlmCallOptions,
  type LlmMessage,
  type LlmPort,
  type LlmResult,
} from '@cvgs/core';
import type { z } from 'zod';

type MessageTuple = ['system' | 'human' | 'ai', string];

function toTuples(messages: LlmMessage[]): MessageTuple[] {
  return messages.map((m) => [
    m.role === 'system' ? 'system' : m.role === 'assistant' ? 'ai' : 'human',
    m.content,
  ]);
}

/**
 * The `LlmPort` implemented with Anthropic (via `@langchain/anthropic`). This is
 * the ONLY place the LLM SDK is imported — `libs/agents`/`libs/core` stay
 * provider-agnostic. Returns output validated against the caller's schema
 * (throwing `ValidationError` so the pipeline's repair loop can react), reports
 * token usage, and forwards streamed text deltas to `onDelta` when streaming.
 */
export function createAnthropicLlm(
  apiKey = process.env['ANTHROPIC_API_KEY'],
): LlmPort {
  return {
    async structured<T>(
      schema: z.ZodType<T>,
      messages: LlmMessage[],
      opts: LlmCallOptions,
    ): Promise<LlmResult<T>> {
      // NOTE: structured output is NOT streamed. Token streaming with
      // `withStructuredOutput` yields an unreliable `parsed` (fails schema
      // validation), so we run the structured call normally and emit a coarse
      // progress ping (below) to keep the writer UX moving.
      const model = new ChatAnthropic({
        model: opts.model,
        apiKey,
        maxTokens: opts.maxTokens ?? 8000,
        // Only send temperature when explicitly requested — newer Claude models
        // reject it ("`temperature` is deprecated for this model.").
        ...(opts.temperature !== undefined
          ? { temperature: opts.temperature }
          : {}),
      });

      if (opts.stream) opts.onDelta?.('Generating…');

      const structured = model.withStructuredOutput(schema, {
        includeRaw: true,
      });

      // API/auth/network errors propagate as-is (NOT wrapped as ValidationError,
      // so the repair loop doesn't retry an unrecoverable failure and the real
      // cause — e.g. a bad key or model id — surfaces to the caller/logs).
      const out = (await structured.invoke(toTuples(messages))) as {
        raw: { usage_metadata?: { input_tokens?: number; output_tokens?: number } };
        parsed: unknown;
      };
      const raw = out.raw;

      // Only a genuine schema mismatch is a ValidationError (repair candidate).
      const result = schema.safeParse(out.parsed);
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
        );
      }

      return {
        value: result.data,
        usage: {
          inputTokens: raw.usage_metadata?.input_tokens ?? 0,
          outputTokens: raw.usage_metadata?.output_tokens ?? 0,
        },
      };
    },
  };
}
