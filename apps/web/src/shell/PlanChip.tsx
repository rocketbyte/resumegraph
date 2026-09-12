import { Link } from 'react-router-dom';
import { planDetails, type UsageView } from '@cvgs/core';

export interface PlanChipProps {
  usage: UsageView | null;
}

/**
 * The plan card pinned to the bottom of the sidebar: plan name, runs remaining,
 * a consumption bar, what is left to spend, and the upgrade action.
 *
 * It is the only piece of colour in an otherwise plain rail, which is what
 * makes it read as an offer rather than as another nav group — but it is a
 * STATUS panel first. Everything persuasive here sits under something true
 * about the account, and the one number a reader acts on is how much they have
 * left, not how much they could buy.
 */
export function PlanChip({ usage }: PlanChipProps) {
  if (!usage) {
    return (
      <div className="shell__plan">
        <p className="shell__plan-name">Plan</p>
        <p className="shell__plan-note">—</p>
      </div>
    );
  }

  const used = Math.max(0, usage.limit - usage.remaining);
  const pct = usage.limit > 0 ? Math.min(100, (used / usage.limit) * 100) : 0;
  const out = usage.remaining <= 0;
  const low = usage.remaining <= 1;
  /*
   * Credits are spent only after the monthly allowance is gone, so somebody at
   * zero with credits in hand is NOT blocked — and the rail is where they will
   * look before concluding they are. Saying "0 of 1 left" and nothing else is
   * how a paying customer comes to believe they cannot use what they bought.
   */
  const credits = usage.credits;

  return (
    <div className="shell__plan">
      {/*
        Plan and remaining share one row, on a common baseline — the two halves
        of a single sentence ("Free Plan: 2 of 3 left"), which is how the eye
        reads them anyway. Stacked, the count read as a second, unrelated fact.
      */}
      <div className="shell__plan-head">
        {/* The catalog's own name, not the id: `planDetails` is what the plans
            page and the account screen render, so the rail cannot call a plan
            something the rest of the product does not. */}
        <span className="shell__plan-name">
          {planDetails(usage.plan).name} plan
        </span>
        <span className="shell__plan-count" data-out={out || undefined}>
          {usage.remaining} of {usage.limit} left
        </span>
      </div>

      <div
        className="shell__plan-bar"
        role="meter"
        aria-valuenow={used}
        aria-valuemin={0}
        aria-valuemax={usage.limit}
        /* The row above is terse by design, so the meter carries the full
           sentence for anyone who cannot see it beside the bar. */
        /*
         * "Resumes", not "tailoring runs". A run is what the server performs; a
         * résumé is what the candidate gets, and it is what the credits line
         * below has always called the same unit. One product cannot price a
         * thing in two words and expect anyone to know they are the same thing.
         */
        aria-label={`${usage.remaining} of ${usage.limit} resumes left this period`}
      >
        <span
          className="shell__plan-bar-fill"
          data-low={low || undefined}
          style={{ width: `${pct}%` }}
        />
      </div>

      {/*
       * What is actually still spendable, when it is not the allowance. Its own
       * row rather than a clause in the note, because it is a BALANCE — the
       * same kind of fact as the count above it, and the reason the amber bar
       * beside it is not the whole story.
       */}
      {credits > 0 && (
        <p className="shell__plan-credits">
          <span className="shell__plan-credits-figure">{credits}</span>
          bought {credits === 1 ? 'resume' : 'resumes'} ready to use
        </p>
      )}

      {/*
       * Says when the allowance comes back, so "2 of 3 left" reads as a cycle
       * rather than as a countdown to nothing — and, when it is gone, says what
       * happens next instead of repeating the cycle at someone who has already
       * reached the end of it.
       */}
      <p className="shell__plan-note">
        {out
          ? credits > 0
            ? 'Bought resumes are used next.'
            : 'Your resumes return at the start of next month.'
          : 'Your resumes refresh each month.'}
      </p>

      {/* Straight to the plans, not to Settings: "Upgrade" that lands on an
          account screen makes the reader hunt for the thing they asked for.

          `/upgrade` rather than `/plans`: the decision gets the whole viewport,
          with no rail beside it offering somewhere else to go. */}
      <Link to="/upgrade" className="ui-btn ui-btn--primary shell__plan-cta">
        Upgrade
      </Link>
    </div>
  );
}
