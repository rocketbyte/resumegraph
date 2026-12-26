import type { AttemptRecord } from './recorder.js';
import type { Quality } from './quality.js';
import type { Step } from './steps.js';

/** Which version a judge preferred, once told which was which. */
export type Preference = 'current' | 'candidate' | 'tie';

/** One step, run once on one case. */
export interface RunRecord {
  step: Step;
  case: string;
  repeat: number;
  /** Whether the step returned a result, after however many attempts. */
  succeeded: boolean;
  attempts: AttemptRecord[];
  /** Absent when the step failed. */
  quality?: Quality;
  /** The judge could not be asked, so what it measures is missing here. */
  unjudged?: true;
  /** Against the earlier results named by `against`. */
  preferred?: Preference;
}

/**
 * Everything one benchmark run measured. Committed to the repository, so it
 * holds identifiers and numbers and never a resume, a posting, an answer or
 * anything a model wrote.
 */
export interface Results {
  label: string;
  /** False until every run is measured and judged. */
  complete: boolean;
  measured_on: string;
  prices_read_on: string;
  /** The one tokenizer `same_tokenizer` was counted with. */
  tokenizer: string;
  judges: { invention: string; comparison: string };
  /** Whether the product shows text before an answer is complete. */
  streams: boolean;
  against?: string;
  cases: string[];
  repeats: number;
  spent_usd: { steps: number; judges: number };
  runs: RunRecord[];
}

/**
 * The provider did not answer: busy, out of reach, or refusing the request. It
 * says nothing about what the step costs, so it is not averaged in as free.
 */
export const providerFailed = (run: RunRecord): boolean =>
  !run.succeeded &&
  ['busy', 'error'].includes(run.attempts.at(-1)?.outcome ?? 'error');

export const mean = (values: readonly number[]): number =>
  values.length === 0
    ? 0
    : values.reduce((sum, value) => sum + value, 0) / values.length;

export function median(values: readonly number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const middle = sorted.length >> 1;
  return sorted.length % 2 === 1
    ? sorted[middle]
    : (sorted[middle - 1] + sorted[middle]) / 2;
}
