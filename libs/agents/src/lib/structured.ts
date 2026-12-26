import {
  LlmIncompleteOutputError,
  LlmValidationExhaustedError,
  ValidationError,
  type LlmMessage,
  type LlmPort,
} from '@resumegraph/core';
import type { z } from 'zod';
import { CORRECTIONS, type AiStep, type ModelSettings } from './ai-steps.js';
import {
  addAttempt,
  noUsage,
  withStepUsage,
  type StepUsage,
} from './step-usage.js';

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

/** What a caller watching the answer being written hears before the result. */
export type DraftEvent =
  | { type: 'delta'; text: string }
  /** The draft so far was rejected: what follows replaces all of it. */
  | { type: 'restart' };

export interface CallOptions<T> {
  /** Corrections allowed after the first attempt. */
  maxRepairs?: number;
  /** Stream the answer as it is generated. */
  onDraft?: (event: DraftEvent) => void;
  verify?: Verify<T>;
  /**
   * What would make an acceptable answer better. Asked for like a correction,
   * but never on the last attempt and never a reason to fail: an answer that
   * passed `verify` is kept, and returned when no later one does better.
   */
  improve?: Verify<T>;
}

type Settings = Pick<AiStep<never>, 'maxTokens' | 'fallback'> & ModelSettings;

/**
 * Call `LlmPort.structured` with BOUNDED repair. The port validates its output
 * against `schema` and throws `ValidationError` when the model's response does
 * not conform; this wrapper re-prompts with the validation error up to
 * `maxRepairs` times, then fails with a typed `LlmValidationExhaustedError`
 * rather than looping (which would burn tokens). Other errors propagate
 * unchanged.
 *
 * A step's `fallback` model takes over for the last attempt, and at once when
 * the step's own model refuses: asked again, it usually refuses again. Neither
 * adds an attempt.
 *
 * `usage` is the sum of EVERY attempt, with how many there were. Each repair is a
 * full-price call, and #11 is the record of what happens when that is only
 * recoverable by reading logs by hand: a run cost ~7x its estimate for weeks. A
 * call that fails for any reason leaves the same sum beside its error
 * (`withStepUsage`), so what was spent before failing is counted too.
 */
export async function callWithRepair<S extends z.ZodTypeAny>(
  llm: LlmPort,
  schema: S,
  messages: LlmMessage[],
  step: Settings,
  options: CallOptions<z.infer<S>> = {},
): Promise<{ value: z.infer<S>; usage: StepUsage }> {
  const usage = noUsage();
  const startedAt = performance.now();
  try {
    const value = await repairLoop(llm, schema, messages, step, options, usage);
    usage.durationMs = Math.round(performance.now() - startedAt);
    return { value, usage };
  } catch (error) {
    usage.durationMs = Math.round(performance.now() - startedAt);
    throw withStepUsage(error, usage);
  }
}

/** The usage a failed call reported, when it got as far as an answer. */
function usageOfAttempt(error: unknown) {
  return error instanceof ValidationError ||
    error instanceof LlmIncompleteOutputError
    ? error.usage
    : undefined;
}

async function repairLoop<S extends z.ZodTypeAny>(
  llm: LlmPort,
  schema: S,
  messages: LlmMessage[],
  step: Settings,
  { maxRepairs = 2, onDraft, verify, improve }: CallOptions<z.infer<S>>,
  usage: StepUsage,
): Promise<z.infer<S>> {
  const conversation: LlmMessage[] = [...messages];
  let running: ModelSettings = step;
  let acceptable: { value: z.infer<S> } | undefined;

  for (let attempt = 0; attempt <= maxRepairs; attempt++) {
    const last = attempt === maxRepairs;
    if (attempt > 0) {
      if (last && step.fallback) running = step.fallback;
      onDraft?.({ type: 'restart' });
    }
    let value: z.infer<S>;
    try {
      const result = await llm.structured<z.infer<S>>(
        schema as z.ZodType<z.infer<S>>,
        conversation,
        {
          model: running.model,
          thinking: running.thinking,
          ...(running.effort && { effort: running.effort }),
          maxTokens: step.maxTokens,
          ...(onDraft && {
            stream: true,
            onDelta: (text) => onDraft({ type: 'delta', text }),
          }),
        },
      );
      addAttempt(usage, running.model, result.usage);
      value = result.value;
    } catch (err) {
      addAttempt(usage, running.model, usageOfAttempt(err));
      const refused =
        err instanceof LlmIncompleteOutputError && err.stopReason === 'refusal';
      if (refused && step.fallback && running !== step.fallback && !last) {
        running = step.fallback;
        continue;
      }
      if (!(err instanceof ValidationError)) {
        // The provider failed while a good answer was only being improved.
        if (acceptable) return acceptable.value;
        throw err;
      }
      if (last) {
        if (acceptable) return acceptable.value;
        throw new LlmValidationExhaustedError(
          `structured output failed validation after ${maxRepairs} repair attempt(s)`,
        );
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
      conversation.push({ role: 'user', content: CORRECTIONS.invalid(detail) });
      continue;
    }

    const wrong = verify?.(value);
    const untidy = last ? null : improve?.(value);
    if (!wrong && !untidy) return value;
    if (!wrong) acceptable = { value };
    if (last) {
      if (acceptable) return acceptable.value;
      throw new SemanticRepairExhaustedError();
    }
    const complaint = [wrong, untidy].filter(Boolean).join('\n\n');
    // Shown its own answer for the same reason as above.
    conversation.push(
      { role: 'assistant', content: JSON.stringify(value) },
      { role: 'user', content: complaint },
    );
  }
  // Unreachable: the loop either returns or throws above.
  throw new LlmValidationExhaustedError();
}
