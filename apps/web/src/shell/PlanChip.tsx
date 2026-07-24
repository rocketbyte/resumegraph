import type { UsageView } from '@cvgs/core';
import { Badge } from '../ui/index.js';

export interface PlanChipProps {
  usage: UsageView | null;
}

/** Compact plan + remaining-runs summary shown below the nav. */
export function PlanChip({ usage }: PlanChipProps) {
  if (!usage) {
    return (
      <div className="shell__plan">
        <Badge tone="neutral">—</Badge>
      </div>
    );
  }
  const tone =
    usage.remaining <= 0 ? 'danger' : usage.remaining <= 1 ? 'warning' : 'accent';
  return (
    <div className="shell__plan">
      <Badge tone="neutral" style={{ textTransform: 'capitalize' }}>
        {usage.plan}
      </Badge>
      <Badge tone={tone}>{usage.remaining} runs left</Badge>
    </div>
  );
}
