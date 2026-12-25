# Design — free-plan-one-time-grant

## Where the grant is counted

Three counters on the existing `usage/{uid}` document — `grant_count`, `grant_source_additions`,
`grant_translations` — beside the monthly ones. The meter already decides "allowance or credit"
inside one transaction over that document; a second document would reopen the double-spend race
the transaction closes.

The month roll resets the monthly counters and **carries** the grant counters, exactly as it
carries `credit_balance`. That is the whole of "never renews".

Rejected: giving Free a fixed period (e.g. `period: 'free'`). The counter has one period for the
whole account, so subscribing to Pro would reset it and cancelling would hand back a full grant.

## Which counter a plan reads

`PLANS[id].renews` — `false` for Free, `true` for paid plans. `allowanceUsed(plan, usage)`
projects the counters the plan is enforced against; `decideReservation` runs on that projection
and returns source `grant` for a plan that does not renew, `allowance` for one that does. The
meter, the usage view and the web's `availability` all read the same projection, so the button
and the server cannot disagree.

`release` refunds the source the reservation recorded, so a reservation taken on Free and
released after an upgrade still goes back to the grant.

## Seeding existing accounts

A stored document with no grant counters was written before this change. If it is a free
account in the current period, its grant counters are seeded from its monthly counters;
otherwise they start at zero. The seed is computed on read and persisted by the next write, so
it needs no migration job. A paid account is not seeded: what it used came from its plan.

## Availability

A spent grant is `reason: 'grant_spent'`, distinct from `allowance_spent`, because the way
forward differs: a monthly allowance comes back, a grant does not.
