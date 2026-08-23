import { Link } from 'react-router-dom';
import type { UsageView } from '@cvgs/core';

export interface PlanChipProps {
  usage: UsageView | null;
}

/**
 * The plan card pinned to the bottom of the sidebar: plan name, runs remaining,
 * a consumption bar, and the upgrade action.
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
  const low = usage.remaining <= 1;

  return (
    <div className="shell__plan">
      {/*
        Plan and remaining share one row, on a common baseline — the two halves
        of a single sentence ("Free Plan: 2 of 3 left"), which is how the eye
        reads them anyway. Stacked, the count read as a second, unrelated fact.
      */}
      <div className="shell__plan-head">
        <span className="shell__plan-name">{usage.plan} plan</span>
        <span className="shell__plan-count">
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
        aria-label={`${usage.remaining} of ${usage.limit} tailoring runs left this period`}
      >
        <span
          className="shell__plan-bar-fill"
          data-low={low || undefined}
          style={{ width: `${pct}%` }}
        />
      </div>
      {/* Says when the allowance comes back, so "2 of 3 left" reads as a cycle
          rather than as a countdown to nothing. */}
      <p className="shell__plan-note">Tailoring runs refresh each month.</p>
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
