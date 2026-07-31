import { Link, useLocation } from 'react-router-dom';
import type { UsageView } from '@cvgs/core';

export interface PlanChipProps {
  usage: UsageView | null;
}

/**
 * The plan card pinned to the bottom of the sidebar: plan name, runs remaining,
 * a consumption bar, and the upgrade action.
 */
export function PlanChip({ usage }: PlanChipProps) {
  const location = useLocation();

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
      <p className="shell__plan-name">{usage.plan} plan</p>
      <p className="shell__plan-note">
        {usage.remaining} of {usage.limit} tailoring runs left
      </p>
      <div
        className="shell__plan-bar"
        role="meter"
        aria-valuenow={used}
        aria-valuemin={0}
        aria-valuemax={usage.limit}
        aria-label="Runs used this period"
      >
        <span
          className="shell__plan-bar-fill"
          data-low={low || undefined}
          style={{ width: `${pct}%` }}
        />
      </div>
      {/* Straight to the plans, not to Settings: "Upgrade" that lands on an
          account screen makes the reader hunt for the thing they asked for. */}
      <Link
        to="/plans"
        state={{ background: location }}
        className="ui-btn ui-btn--primary ui-btn--sm shell__plan-cta"
      >
        Upgrade
      </Link>
    </div>
  );
}
