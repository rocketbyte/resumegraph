/**
 * Personal-data (PII) convention for cv-graph-stack.
 *
 * Resume text, the structured resume object, and interview answers are dense
 * personal data. We mark them two ways so retention/deletion logic can target
 * them mechanically:
 *
 *   1. The `PersonalData<T>` type alias below wraps the type at its declaration.
 *   2. A `@pii` JSDoc tag on the declaration (grep-able across the codebase).
 *
 * `PersonalData<T>` is intentionally transparent (`= T`): it changes nothing at
 * runtime and adds no structural constraints — it is a documented marker, so the
 * value stays a plain, JSON-Schema-convertible shape usable as LLM output.
 */
export type PersonalData<T> = T;

/** @pii Raw resume text as uploaded or pasted by the candidate. */
export type ResumeText = PersonalData<string>;

/** Target job description text (user-provided, not the candidate's own PII). */
export type JobText = string;

/** @pii A single answer the candidate gave during the gap interview. */
export interface InterviewAnswer {
  requirement_id: string;
  question: string;
  answer: PersonalData<string>;
}
