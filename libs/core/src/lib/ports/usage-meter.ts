export interface Reservation {
  id: string;
  owner_id: string;
}

/**
 * Gates billable work against a plan limit. `reserve` is called in the same
 * transaction that creates a run and returns null when the user is at their
 * limit, so no billable LLM call proceeds. A reservation is `commit`ted once the
 * run consumes quota, or `release`d if the run failed before any LLM call (which
 * leaves consumed quota unchanged).
 */
export interface UsageMeter {
  /** Returns null when the user is over their plan limit. */
  reserve(owner_id: string): Promise<Reservation | null>;
  commit(reservation: Reservation): Promise<void>;
  release(reservation: Reservation): Promise<void>;
}
