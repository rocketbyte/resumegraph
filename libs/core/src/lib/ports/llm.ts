import type { z } from 'zod';

export interface LlmMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
  /**
   * Marks the end of a prefix that is stable across calls, so an adapter that
   * supports prompt caching can set a breakpoint here. Set it on the last
   * message whose content does not vary between runs — the prompt author knows
   * what is stable, the adapter knows how to express it.
   *
   * Ordering is what makes this pay: caching is a PREFIX match, so stable
   * content (the candidate's resume, which one user reuses across many
   * postings) must be rendered BEFORE volatile content (this posting's
   * requirements). A breakpoint after volatile content caches nothing reusable.
   */
  cacheBreakpoint?: boolean;
}

/**
 * Per-call options. The caller names the model and how it is to work (in the
 * product, the step's entry in `ai-steps.ts`), so the port hardcodes neither.
 */
export interface LlmCallOptions {
  /** concrete provider model id */
  model: string;
  /** stream tokens internally (writer); the resolved value is still returned */
  stream?: boolean;
  /**
   * Invoked with incremental text as it streams (only when `stream` is true), so
   * a caller can relay progress during a long rewrite. The final validated value
   * is still returned by `structured`.
   */
  onDelta?: (textDelta: string) => void;
  /**
   * Whether the model reasons before it answers. Always stated: reasoning is
   * paid output, and a model's own default must not decide it.
   */
  thinking: 'off' | 'adaptive';
  /** How much work the model puts in, for a model that lets the caller choose. */
  effort?: 'low' | 'medium' | 'high';
  temperature?: number;
  /** The longest answer allowed, reasoning included. */
  maxTokens?: number;
}

export interface LlmUsage {
  /** tokens billed at full input price (excludes anything served from cache) */
  inputTokens: number;
  outputTokens: number;
  /**
   * Tokens served from a cached prefix (~0.1x input price), when the provider
   * reports it. Total prompt size is `inputTokens + cacheReadTokens +
   * cacheWriteTokens` — reading `inputTokens` alone under-reports a cache hit.
   */
  cacheReadTokens?: number;
  /** tokens written to the cache on this call (~1.25x input price) */
  cacheWriteTokens?: number;
  /** milliseconds to the first generated text, when the adapter was asked to time it */
  firstTokenMs?: number;
}

export interface LlmResult<T> {
  value: T;
  usage: LlmUsage;
}

/**
 * Provider-agnostic LLM access. The only method returns a value validated
 * against a caller-supplied Zod schema (structured output). The provider SDK
 * lives ONLY in an adapter implementing this interface — never in `libs/core`
 * or in graph logic.
 *
 * A response that was paid for and not usable is raised as an error carrying
 * the `usage` it cost, so a rejected call is counted like an accepted one.
 */
export interface LlmPort {
  structured<T>(
    schema: z.ZodType<T>,
    messages: LlmMessage[],
    opts: LlmCallOptions,
  ): Promise<LlmResult<T>>;
}
