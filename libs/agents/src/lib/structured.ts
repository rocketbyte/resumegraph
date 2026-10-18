import {
  LlmValidationExhaustedError,
  ValidationError,
  type LlmCallOptions,
  type LlmMessage,
  type LlmPort,
  type LlmResult,
} from '@resumegraph/core';
import type { z } from 'zod';

/**
 * A check the schema cannot express, run on a structurally valid value.
 *
 * Returns the correction to send back, or `null` when the value is acceptable.
 * The message is re-sent to the model and may be recorded on a span, so it must
 * name identifiers and rules — never resume text, an answer, or an employer.
 */
export type Verify<T> = (value: T) => string | null;

/**
 * A response that was well-formed every time and wrong every time.
 *
 * Distinct from `LlmValidationExhaustedError` because the two mean different
 * things to whoever reads the log: that one says the model could not produce the
 * shape, this one says it produced the shape and would not obey a constraint.
 * Retrying is reasonable for the first and pointless for the second.
 */
export class SemanticRepairExhaustedError extends Error {
  constructor(message = 'model output failed a semantic check after repair') {
    super(message);
    this.name = 'SemanticRepairExhaustedError';
  }
}

/**
 * Call `LlmPort.structured` with BOUNDED repair. The port validates its output
 * against `schema` and throws `ValidationError` when the model's response does
 * not conform; this wrapper re-prompts with the validation error up to
 * `maxRepairs` times, then fails with a typed `LlmValidationExhaustedError`
 * rather than looping (which would burn tokens). Non-validation errors propagate
 * unchanged.
 *
 * Returns `attempts` — how many model calls the value actually cost. Each repair
 * is a full-price call, and #11 is the record of what happens when that number
 * is only recoverable by reading logs by hand: a run cost ~7x its estimate for
 * weeks. The caller reports it on its span, so repair activity aggregates per
 * node instead of being reconstructed after the invoice.
 */
export async function callWithRepair<S extends z.ZodTypeAny>(
  llm: LlmPort,
  schema: S,
  messages: LlmMessage[],
  opts: LlmCallOptions,
  maxRepairs = 2,
  verify?: Verify<z.infer<S>>,
): Promise<LlmResult<z.infer<S>> & { attempts: number }> {
  const conversation: LlmMessage[] = [...messages];

  for (let attempt = 0; attempt <= maxRepairs; attempt++) {
    try {
      const result = await llm.structured<z.infer<S>>(
        schema as z.ZodType<z.infer<S>>,
        conversation,
        opts,
      );
      const complaint = verify?.(result.value);
      if (complaint) {
        if (attempt === maxRepairs) throw new SemanticRepairExhaustedError();
        // Same two-message shape the schema path uses, and for the same reason:
        // a model asked to fix a response it cannot see regenerates from
        // scratch and tends to reproduce the fault at full price.
        conversation.push({
          role: 'assistant',
          content: JSON.stringify(result.value),
        });
        conversation.push({ role: 'user', content: complaint });
        continue;
      }
      // `attempt` is 0-based; `attempts` counts calls made, so a first-try
      // success is 1 rather than 0.
      return { ...result, attempts: attempt + 1 };
    } catch (err) {
      if (err instanceof SemanticRepairExhaustedError) throw err;
      if (!(err instanceof ValidationError) || attempt === maxRepairs) {
        if (err instanceof ValidationError) {
          throw new LlmValidationExhaustedError(
            `structured output failed validation after ${maxRepairs} repair attempt(s)`,
          );
        }
        throw err;
      }
      const detail = err.issues
        .map((i) => `${i.path.join('.') || '(root)'}: ${i.message}`)
        .join('; ');
      // Show the model what it actually produced. Without this it is asked to
      // fix a response it cannot see, so it regenerates from scratch and often
      // reproduces the same fault — burning the whole cap at full price.
      if (err.output !== undefined) {
        conversation.push({
          role: 'assistant',
          content: JSON.stringify(err.output),
        });
      }
      conversation.push({
        role: 'user',
        content:
          `That response failed schema validation: ${detail}. ` +
          'Return the same content corrected to match the required schema exactly. ' +
          'Change only what the validation errors call out.',
      });
    }
  }
  // Unreachable: the loop either returns or throws above.
  throw new LlmValidationExhaustedError();
}
