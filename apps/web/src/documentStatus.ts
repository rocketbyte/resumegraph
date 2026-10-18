import type { RunSummary } from '@resumegraph/core';
import { m } from './i18n/index.js';

export type RunStatus = RunSummary['status'];

/**
 * What a document's state is CALLED, in one place.
 *
 * The stored values are pipeline node names — `analyzing`, `writing`,
 * `awaiting_answers` — and they were reaching the screen almost unaltered. The
 * library card mapped them to labels of its own, the preview header printed
 * `run.status` raw beside the word "Generated", and neither list was the other.
 *
 * Two rules, both of them UX rather than plumbing:
 *
 * 1. **Say it from the candidate's side.** "Awaiting answers" is the server
 *    waiting; "Needs your answers" is the candidate being asked. Only one of
 *    those tells somebody scanning a grid which card to press.
 *
 * 2. **A failure is not an accusation.** "Failed" reads like the candidate did
 *    something wrong to a document they paid for. "Didn't finish" is the same
 *    fact without the blame, and it is what actually happened.
 *
 * `done` is deliberately terse. A finished document's state is the least
 * interesting thing about it — the title, the score and the actions are what
 * the card is for — so it says the one word that means "you can use this".
 */
const STATUS_LABELS: Record<RunStatus, () => string> = {
  done: m.status_done,
  awaiting_answers: m.status_awaiting_answers,
  analyzing: m.status_analyzing,
  writing: m.status_writing,
  failed: m.status_failed,
};

/** The status in words, in the reader's language. */
export function statusLabel(status: RunStatus): string {
  return STATUS_LABELS[status]();
}

/**
 * The badge variant for each state.
 *
 * `awaiting_answers` is the only state that is WAITING ON THE CANDIDATE, so it
 * is the only one that gets the warning tone — a colour used for everything
 * would tell nobody anything. The two in-flight states are neutral because
 * there is nothing to do about them but wait.
 */
export const STATUS_VARIANT = {
  done: 'success',
  awaiting_answers: 'warning',
  analyzing: 'secondary',
  writing: 'default',
  failed: 'destructive',
} as const;

/**
 * Whether this state is waiting on the CANDIDATE rather than on the system.
 *
 * The one distinction a library grid should make: which of these needs me?
 */
export function needsYou(status: RunStatus): boolean {
  return status === 'awaiting_answers';
}
