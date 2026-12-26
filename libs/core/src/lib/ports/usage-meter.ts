import type { MeteredOperation, ReservationSource } from '../plans.js';

export interface Reservation {
  id: string;
  owner_id: string;
  /**
   * Which allowance this drew against (#41). `release` refunds the same one, so
   * a failed source addition cannot hand back a tailoring run. A cover letter
   * on a plan whose letters share the resumes drew a `run`, and says so.
   */
  operation: MeteredOperation;
  /**
   * Which bucket the unit came from. `release` refunds this one — returning a
   * credit-drawn reservation to the allowance counter would hand back a free run
   * and lose the credit the user paid for.
   */
  source: ReservationSource;
}

/**
 * Gates billable work against a plan limit. `reserve` is called in the same
 * transaction that creates a run and returns null when the user has neither
 * allowance nor credit left, so no billable LLM call proceeds. A reservation is
 * spent unless it is `release`d, which happens when the run failed before any
 * LLM call.
 *
 * `reserve` draws the month's plan allowance first and falls back to purchased
 * credits, both inside one atomic operation — split across two, a user at their
 * cap holding one credit could spend it twice.
 */
export interface ReserveOptions {
  /**
   * A lower ceiling than the plan's for this operation, checked in the same
   * transaction as the reservation — a guest's one lifetime import (#117).
   */
  ceiling?: number;
  /**
   * A cover letter whose resume was bought with a credit, and which the caller
   * has claimed as that credit's included letter (#183).
   */
  letterIncluded?: boolean;
}

export interface UsageMeter {
  /**
   * Returns null when the allowance for `operation` is spent and no credit
   * remains. Defaults to `'run'`, so every existing call site means what it
   * always meant.
   *
   * Allowances are **independent**: exhausting the career-record allowance must
   * leave the tailoring allowance untouched, because a plan advertising a number
   * of tailored resumes has to deliver that number regardless of how many
   * documents the candidate folded in.
   */
  reserve(
    owner_id: string,
    operation?: MeteredOperation,
    options?: ReserveOptions,
  ): Promise<Reservation | null>;
  release(reservation: Reservation): Promise<void>;
}
