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
      const model = new ChatAnthropic({
        model: opts.model,
        apiKey,
        maxTokens: opts.maxTokens ?? 8000,
        temperature: opts.temperature ?? 0,
        streaming: Boolean(opts.stream),
        callbacks:
          opts.stream && opts.onDelta
            ? [
                {
                  handleLLMNewToken(token: string) {
                    opts.onDelta?.(token);
                  },
                },
              ]
            : undefined,
      });

      const structured = model.withStructuredOutput(schema, {
        includeRaw: true,
      });

      let raw: { usage_metadata?: { input_tokens?: number; output_tokens?: number } };
      let parsed: unknown;
      try {
        const out = (await structured.invoke(toTuples(messages))) as {
          raw: typeof raw;
          parsed: unknown;
        };
        raw = out.raw;
        parsed = out.parsed;
      } catch (err) {
        throw new ValidationError('LLM did not return usable structured output', [
          {
            code: 'custom',
            path: [],
            message: err instanceof Error ? err.message : String(err),
          } as z.core.$ZodIssue,
        ]);
      }

      const result = schema.safeParse(parsed);
      if (!result.success) {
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
