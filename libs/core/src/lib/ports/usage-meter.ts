import type { ReservationSource } from '../plans.js';

export interface Reservation {
  id: string;
  owner_id: string;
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
export interface UsageMeter {
  /** Returns null when the plan allowance is spent and no credit remains. */
  reserve(owner_id: string): Promise<Reservation | null>;
  release(reservation: Reservation): Promise<void>;
}
