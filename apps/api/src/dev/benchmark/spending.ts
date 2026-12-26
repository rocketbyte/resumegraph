/** The next call could pass the limit, so it was not started. */
export class SpendingLimitReachedError extends Error {
  constructor(limit: number) {
    super(`the next call could pass the spending limit of $${limit}`);
    this.name = 'SpendingLimitReachedError';
  }
}

/**
 * Holds a run to its spending limit.
 *
 * A call reserves the most it can cost before it starts and settles for what it
 * did cost, so calls running at the same time cannot pass the limit together.
 * One that does not fit waits for the others to settle, and is refused when
 * there is nothing left to wait for.
 */
export class SpendingLimit {
  private reserved = 0;
  private waiting: (() => void)[] = [];

  constructor(
    private readonly limit: number,
    /** Spent before this run, under the same limit. */
    private total: number,
    /**
     * Told the total whenever it changes, with calls still running counted at
     * their most: an interrupted run must not forget them.
     */
    private readonly onSpent: (total: number) => void = () => undefined,
  ) {}

  get spent(): number {
    return this.total;
  }

  async reserve(most: number): Promise<{ settle: (cost: number) => void }> {
    while (this.total + this.reserved + most > this.limit) {
      if (this.reserved === 0) throw new SpendingLimitReachedError(this.limit);
      await new Promise<void>((resolve) => this.waiting.push(resolve));
    }
    this.reserved += most;
    this.onSpent(this.total + this.reserved);
    return {
      settle: (cost) => {
        this.reserved -= most;
        // Sums of cents drift: with nothing running, nothing is reserved.
        if (this.reserved < 1e-9) this.reserved = 0;
        this.total += cost;
        this.onSpent(this.total + this.reserved);
        this.waiting.splice(0).forEach((wake) => wake());
      },
    };
  }
}
