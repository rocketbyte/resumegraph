import type { z } from 'zod';

export interface LlmMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

/**
 * Per-call options. `model` is a concrete provider model id resolved by the
 * caller (agent-pipeline exposes named tiers; runs-api maps them to ids), so the
 * port never hardcodes a model.
 */
export interface LlmCallOptions {
  /** concrete provider model id (writer tier vs analyst tier resolved upstream) */
  model: string;
  /** stream tokens internally (writer); the resolved value is still returned */
  stream?: boolean;
  /**
   * Invoked with incremental text as it streams (only when `stream` is true), so
   * a caller can relay progress during a long rewrite. The final validated value
   * is still returned by `structured`.
   */
  onDelta?: (textDelta: string) => void;
  temperature?: number;
  maxTokens?: number;
}

export interface LlmUsage {
  inputTokens: number;
  outputTokens: number;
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
 */
export interface LlmPort {
  structured<T>(
    schema: z.ZodType<T>,
    messages: LlmMessage[],
    opts: LlmCallOptions,
  ): Promise<LlmResult<T>>;
}
