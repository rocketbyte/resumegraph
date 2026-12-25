## ADDED Requirements

### Requirement: A subscription changes only through an explicit state machine

`libs/core` SHALL define a pure transition function over the subscription states `active`,
`past_due`, `cancelled`, `suspended` and `ended`. It SHALL be the only code that computes a new
subscription record from a payment event. A transition the table does not allow SHALL leave the
record unchanged. The event SHALL still be recorded as handled, so a provider retry does not keep
re-applying it.

An event naming a subscription other than the one on record SHALL be ignored. The only exception is
an activation, which replaces the record.

Every applied change SHALL increment the record's `revision`.

#### Scenario: A late notification about a replaced subscription changes nothing

- **WHEN** an account has re-subscribed and a cancellation arrives for its previous subscription
- **THEN** the current subscription is unchanged

#### Scenario: An ended subscription does not come back

- **WHEN** a payment or reactivation arrives for a subscription that has ended
- **THEN** the record stays ended

#### Scenario: A failed renewal is past due, not ended

- **WHEN** the provider reports a failed payment on an active subscription
- **THEN** the status becomes past due, the retry date is recorded, and the plan stays in force

#### Scenario: A suspension is recoverable

- **WHEN** a suspended subscription is activated or paid again
- **THEN** it becomes active

### Requirement: Entitlement is derived from the state and the time

The enforced plan SHALL be the subscription's plan when the status is `active` or `past_due`, and
when it is `cancelled` with a period end still in the future. In every other case it SHALL be the
free plan, including a cancelled subscription whose period end has passed and whose ending no
notification has reported.

#### Scenario: A cancelled plan stops at its period end without a notification

- **WHEN** a cancelled subscription's period end passes and no ended notification has arrived
- **THEN** the account is enforced on the free plan

#### Scenario: A suspended plan is not enforced

- **WHEN** the subscription is suspended
- **THEN** the account is enforced on the free plan

### Requirement: The owner-facing view reports the lifecycle

The usage view SHALL report the subscription's status, the term billed now, a pending term and when
it takes effect, the next payment retry date when a payment failed, and the revision.

#### Scenario: A scheduled switch is visible

- **WHEN** a switch to another term has been approved
- **THEN** the view reports the held term, the pending term, and the date it takes effect

### Requirement: One availability rule decides both the meter and the interface

`libs/core` SHALL define the reserve decision (allowance first, then credits for a tailoring run,
otherwise refused) once. The meter SHALL enforce it. The web app SHALL use the same rule, applied to
the owner-facing view, to show whether an AI action can start and why not. The server SHALL remain
the authority.

#### Scenario: The interface disables an action the server would refuse

- **WHEN** the tailoring allowance is spent and no credit remains
- **THEN** the action to start a tailoring run is shown unavailable, with the reason and a way to
  get more

#### Scenario: Credits keep a tailoring run available

- **WHEN** the allowance is spent and a credit remains
- **THEN** starting a tailoring run is shown available

### Requirement: The web app keeps billing state current without reloading

The web app SHALL hold the usage view in one shared cache that every screen reads. It SHALL refetch
when the window regains focus or the network reconnects. It SHALL poll briefly after the user
completes, switches or cancels at the provider, until the change is visible or a time limit passes.
A billing response SHALL replace the cached view without a second request. An AI action SHALL
refresh the view when it finishes.

A transition that needs the user's attention SHALL be surfaced. A failed payment and a suspension
SHALL be shown as a persistent notice with the provider as the way to resolve it. A renewal, an
activation, a scheduled or applied switch, and a cancellation SHALL be shown as a transient
confirmation.

#### Scenario: A failed renewal is shown on the next focus

- **WHEN** the provider reports a failed payment while the app is open in a background tab
- **THEN** on returning to the tab the app shows that the payment failed and when it will be retried

#### Scenario: A return from the provider settles without a reload

- **WHEN** the buyer returns and the provider's notification lands a few seconds later
- **THEN** the screen updates to the new state without a reload
