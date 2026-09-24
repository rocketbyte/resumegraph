# compact-plan-usage

## Why

The plan card was the tallest and loudest block in the sidebar: a tinted panel with five lines of
text and a full-width filled button, sitting between the navigation and the account. It competed
with the navigation on every screen, and it disappeared entirely when the rail was collapsed —
the one state where the candidate has least else to look at.

## What Changes

- **The plan becomes one line of the account card**, above the candidate's name: a small usage
  ring, the plan name, what is left, and a compact **Upgrade** pill that is always visible.
- **The line opens the details** in a small panel: the plan, the meter, bought resumes, when the
  allowance returns, and a link to the plans.
- **A spendable balance is never hidden**: when the allowance is gone but bought resumes remain,
  the line says so ("4 bought left") instead of "0 of 3 left".
- **The collapsed rail keeps the ring**, which opens the same details beside the rail.
- Upgrade turns filled when the allowance is nearly or fully spent.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `app-shell`: the sidebar presents the plan as a compact usage line with the details on demand.

## Impact

- `apps/web`: `PlanChip`, `Sidebar`, `shell.css`; tests.
- No API change. No PII: the line shows the account's own counts.
