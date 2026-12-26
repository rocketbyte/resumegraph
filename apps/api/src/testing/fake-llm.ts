import {
  ValidationError,
  type LlmCallOptions,
  type LlmMessage,
  type LlmPort,
  type LlmResult,
} from '@resumegraph/core';
import type { z } from 'zod';

/** What every call costs here, accepted or not. */
const USAGE = { inputTokens: 5, outputTokens: 7 };

/** Deterministic `LlmPort` for API route tests: queued, schema-validated responses. */
export class FakeLlm implements LlmPort {
  readonly calls: { model: string; stream: boolean }[] = [];
  private readonly queue: unknown[];

  constructor(responses: unknown[]) {
    this.queue = [...responses];
  }

  async structured<T>(
    schema: z.ZodType<T>,
    _messages: LlmMessage[],
    opts: LlmCallOptions,
  ): Promise<LlmResult<T>> {
    this.calls.push({ model: opts.model, stream: Boolean(opts.stream) });
    if (opts.stream && opts.onDelta) {
      opts.onDelta('drafting ');
      opts.onDelta('resume…');
    }
    const next = this.queue.shift();
    const res = schema.safeParse(next);
    if (!res.success) {
      throw new ValidationError(
        'fake output invalid',
        res.error.issues,
        next,
        USAGE,
      );
    }
    return { value: res.data, usage: USAGE };
  }
}

export {
  sampleCoverLetter,
  sampleGapReport,
  sampleJobSpec,
  sampleTailored,
} from '../dev/samples.js';
