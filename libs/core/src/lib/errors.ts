import type { z } from 'zod';

/** Base for all domain errors, carrying a stable machine-readable `code`. */
export class DomainError extends Error {
  constructor(
    message: string,
    readonly code: string,
  ) {
    super(message);
    this.name = new.target.name;
  }
}

/**
 * A value failed schema validation. `issues` mirrors Zod's issue list; `output`
 * carries the rejected value when there is one, so a repair loop can re-prompt
 * with the response the model actually produced instead of asking it to
 * regenerate blind. See `llm-cost-optimization`.
 */
export class ValidationError extends DomainError {
  constructor(
    message: string,
    readonly issues: readonly z.core.$ZodIssue[],
    readonly output?: unknown,
  ) {
    super(message, 'validation_error');
  }
}

/** The pipeline exhausted its structured-output repair attempts. */
export class LlmValidationExhaustedError extends DomainError {
  constructor(message = 'LLM output failed validation after repair attempts') {
    super(message, 'llm_validation_exhausted');
  }
}

/** The caller is not authenticated (missing or invalid credentials). */
export class UnauthorizedError extends DomainError {
  constructor(message = 'unauthorized') {
    super(message, 'unauthorized');
  }
}

/** An upload's content type is not supported for extraction. */
export class UnsupportedMediaTypeError extends DomainError {
  constructor(contentType: string) {
    super(`unsupported media type: ${contentType}`, 'unsupported_media_type');
  }
}

/** A discriminated result so callers can branch without try/catch. */
export type ParseResult<T> =
  | { ok: true; value: T }
  | { ok: false; error: ValidationError };

/** Parse `input` with `schema`, returning a typed result (never throws). */
export function safeParse<T>(
  schema: z.ZodType<T>,
  input: unknown,
): ParseResult<T> {
  const result = schema.safeParse(input);
  if (result.success) return { ok: true, value: result.data };
  return {
    ok: false,
    error: new ValidationError('validation failed', result.error.issues),
  };
}

/** Parse `input` with `schema`, throwing a {@link ValidationError} on failure. */
export function parse<T>(schema: z.ZodType<T>, input: unknown): T {
  const result = safeParse(schema, input);
  if (!result.ok) throw result.error;
  return result.value;
}
