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
import { z } from 'zod';
import { ADAPTER_SETTINGS } from '../../adapters/anthropic-llm.js';
import {
  billedCost,
  modelledCost,
  worstCost,
  type BilledTokens,
} from './prices.js';
import type { SpendingLimit } from './spending.js';

/** How an attempt ended. A code, never a message: results hold no text. */
export type AttemptOutcome =
  | 'accepted'
  /** the answer did not match the step's schema */
  | 'rejected_schema'
  /** the answer matched it and failed one of the step's own checks */
  | 'rejected_check'
  | 'max_tokens'
  | 'refusal'
  | 'busy'
  | 'error';

/** One model call, in numbers. */
export interface AttemptRecord extends BilledTokens {
  model: string;
  thinking: string;
  /** Absent when the model was left at its own setting. */
  effort?: string;
  max_tokens: number;
  outcome: AttemptOutcome;
  first_token_ms: number | null;
  /** When the candidate could first read a part of a streamed resume. */
  first_part_ms?: number;
  total_ms: number;
  /** What was charged, and what it costs with an empty and with a warm cache. */
  billed_usd: number;
  cold_usd: number;
  warm_usd: number;
  /** The same text, counted by one tokenizer; null when it could not be counted. */
  same_tokenizer: { input: number; output: number } | null;
}

/** Counts text with one tokenizer. Free. */
export type CountTokens = (text: string) => Promise<number>;

/**
 * Everything a request sends, as text: `head` is the system prompt and the
 * schema, `marked` everything up to the last cache breakpoint.
 */
export function requestText(
  schema: z.ZodType,
  messages: readonly LlmMessage[],
): { head: string; marked: string; whole: string } {
  const text = (some: readonly LlmMessage[]) =>
    some.map((m) => m.content).join('\n');
  const rest = messages.filter((m) => m.role !== 'system');
  const head = `${text(messages.filter((m) => m.role === 'system'))}\n${JSON.stringify(z.toJSONSchema(schema, { io: 'input' }))}`;
  const declared =
    rest.map((m) => Boolean(m.cacheBreakpoint)).lastIndexOf(true) + 1;
  return {
    head,
    marked: declared ? `${head}\n${text(rest.slice(0, declared))}` : head,
    whole: `${head}\n${text(rest)}`,
  };
}

/**
 * The summary, complete: the first part of the resume the writing screen shows
 * (`streamedResume.ts` in the app shows a string once it is closed).
 */
const FIRST_PART = /"summary"\s*:\s*"(?:[^"\\]|\\.)+"/;

function outcomeOf(error: unknown): AttemptOutcome {
  if (error instanceof ValidationError) return 'rejected_schema';
  if (error instanceof LlmIncompleteOutputError) return error.stopReason;
  if (error instanceof ModelBusyError) return 'busy';
  return 'error';
}

function usageOf(error: unknown): LlmUsage | undefined {
  return error instanceof ValidationError ||
    error instanceof LlmIncompleteOutputError
    ? error.usage
    : undefined;
}

const billedTokens = (usage: LlmUsage | undefined): BilledTokens => ({
  input: usage?.inputTokens ?? 0,
  cache_read: usage?.cacheReadTokens ?? 0,
  cache_write: usage?.cacheWriteTokens ?? 0,
  output: usage?.outputTokens ?? 0,
});

/** Whether the provider answered with a refusal to serve, which it does not bill. */
function notBilled(error: unknown): boolean {
  return (
    error instanceof ModelBusyError ||
    typeof (error as { status?: unknown } | null)?.status === 'number'
  );
}

/**
 * Wrap the product's own `LlmPort` so every attempt of ONE step is recorded and
 * paid for within the limit. The pipeline cannot tell the difference.
 */
export function recordStep(
  llm: LlmPort,
  limit: SpendingLimit,
  count: CountTokens,
): { llm: LlmPort; finish: (succeeded: boolean) => AttemptRecord[] } {
  const attempts: AttemptRecord[] = [];
  /** What the previous attempt had cached, which a correction on its model reads. */
  let previous = { model: '', marked: 0 };

  async function record(call: {
    opts: LlmCallOptions;
    request: ReturnType<typeof requestText>;
    tokens: BilledTokens;
    first_token_ms: number | null;
    first_part_ms: number | undefined;
    answer: unknown;
    outcome: AttemptOutcome;
    billed_usd: number;
    total_ms: number;
  }): Promise<void> {
    const { opts, request, tokens, answer } = call;
    const prompt = tokens.input + tokens.cache_read + tokens.cache_write;
    const text =
      typeof answer === 'string'
        ? answer
        : answer
          ? JSON.stringify(answer)
          : '';
    // The answer is already paid for: failing to count it must not lose it.
    const counted = await Promise.all([
      count(request.head),
      count(request.whole),
      count(request.marked),
      // An answer cut off or refused is not returned, only counted.
      text ? count(text) : tokens.output,
    ]).catch(() => null);
    /** How many of the billed prompt tokens a leading part of it takes. */
    const leading = (part: string, partTokens: number | undefined) =>
      Math.round(
        prompt *
          (counted && partTokens !== undefined
            ? partTokens / counted[1]
            : part.length / request.whole.length),
      );
    const head = leading(request.head, counted?.[0]);
    const marked = leading(request.marked, counted?.[2]);
    const corrected = previous.model === opts.model ? previous.marked : 0;
    const cost = (cached: number) =>
      modelledCost(opts.model, {
        prompt,
        marked,
        cached,
        output: tokens.output,
      });
    attempts.push({
      model: opts.model,
      thinking: opts.thinking,
      ...(opts.effort && { effort: opts.effort }),
      max_tokens: opts.maxTokens ?? ADAPTER_SETTINGS.maxTokens,
      outcome: call.outcome,
      ...tokens,
      first_token_ms: call.first_token_ms,
      ...(call.first_part_ms !== undefined && {
        first_part_ms: call.first_part_ms,
      }),
      total_ms: call.total_ms,
      billed_usd: call.billed_usd,
      cold_usd: cost(corrected),
      warm_usd: cost(corrected || head),
      same_tokenizer: counted && { input: counted[1], output: counted[3] },
    });
    previous = { model: opts.model, marked };
  }

  return {
    llm: {
      async structured(schema, messages, opts) {
        const request = requestText(schema, messages);
        const most = worstCost(
          opts.model,
          request.whole,
          opts.maxTokens ?? ADAPTER_SETTINGS.maxTokens,
        );
        const reservation = await limit.reserve(most);
        const startedAt = performance.now();
        let result: LlmResult<unknown> | undefined;
        let failure: unknown;
        let streamed = '';
        let first_part_ms: number | undefined;
        const onDelta = (text: string) => {
          if (first_part_ms === undefined) {
            streamed += text;
            if (FIRST_PART.test(streamed)) {
              first_part_ms = Math.round(performance.now() - startedAt);
            }
          }
          opts.onDelta?.(text);
        };
        try {
          result = await llm.structured(schema, messages, {
            ...opts,
            ...(opts.onDelta && { onDelta }),
          });
        } catch (error) {
          failure = error;
        }
        const total_ms = Math.round(performance.now() - startedAt);
        const usage = result ? result.usage : usageOf(failure);
        const billed_usd = usage
          ? billedCost(opts.model, billedTokens(usage))
          : // A call that broke before an answer may have been billed: assume so.
            notBilled(failure)
            ? 0
            : most;
        reservation.settle(billed_usd);
        await record({
          opts,
          request,
          tokens: billedTokens(usage),
          first_token_ms: usage?.firstTokenMs ?? null,
          first_part_ms,
          answer: result
            ? result.value
            : failure instanceof ValidationError && failure.output,
          outcome: result ? 'accepted' : outcomeOf(failure),
          billed_usd,
          total_ms,
        });
        if (!result) throw failure;
        return result as never;
      },
    },
    /**
     * The attempts, once the step has ended. An answer that was followed by
     * another, or by a failure, was turned down by the step's own check.
     */
    finish: (succeeded) =>
      attempts.map((attempt, i) =>
        attempt.outcome === 'accepted' &&
        !(succeeded && i === attempts.length - 1)
          ? { ...attempt, outcome: 'rejected_check' }
          : attempt,
      ),
  };
}
