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
import type { AnswerAttribution, RoleOption } from './attribution.js';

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
  /**
   * Where the candidate said the experience happened. Stored with the answer
   * rather than derived later: it is something they told us, and re-deriving it
   * after the fact is the guess this field exists to replace.
   */
  attribution?: AnswerAttribution;
  /**
   * The roles {@link attribution} names, as they read when the candidate chose
   * them.
   *
   * Redundant with the keys on purpose. A key is an identity, not a label, and
   * every later reader — the writer, the cover letter, the review, the evidence
   * log — needs to say "at Acme Corp" rather than resolve an opaque string. More
   * importantly it is a **snapshot**: the candidate confirmed a role as it read
   * that day, and re-resolving it against a record edited since would show them
   * something they never agreed to. Same reason a finished run keeps its own
   * grounding text.
   */
  attributed_roles?: RoleOption[];
}
