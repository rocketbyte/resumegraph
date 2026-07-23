import {
  LlmValidationExhaustedError,
  ValidationError,
  type LlmCallOptions,
  type LlmMessage,
  type LlmPort,
  type LlmResult,
} from '@cvgs/core';
import type { z } from 'zod';

/**
 * Call `LlmPort.structured` with BOUNDED repair. The port validates its output
 * against `schema` and throws `ValidationError` when the model's response does
 * not conform; this wrapper re-prompts with the validation error up to
 * `maxRepairs` times, then fails with a typed `LlmValidationExhaustedError`
 * rather than looping (which would burn tokens). Non-validation errors propagate
 * unchanged.
 */
export async function callWithRepair<S extends z.ZodTypeAny>(
  llm: LlmPort,
  schema: S,
  messages: LlmMessage[],
  opts: LlmCallOptions,
  maxRepairs = 2,
): Promise<LlmResult<z.infer<S>>> {
  const conversation: LlmMessage[] = [...messages];

  for (let attempt = 0; attempt <= maxRepairs; attempt++) {
    try {
      return await llm.structured<z.infer<S>>(
        schema as z.ZodType<z.infer<S>>,
        conversation,
        opts,
      );
    } catch (err) {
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
      conversation.push({
        role: 'user',
        content:
          `Your previous response failed schema validation: ${detail}. ` +
          'Return corrected JSON that matches the required schema exactly.',
      });
    }
  }
  // Unreachable: the loop either returns or throws above.
  throw new LlmValidationExhaustedError();
}
