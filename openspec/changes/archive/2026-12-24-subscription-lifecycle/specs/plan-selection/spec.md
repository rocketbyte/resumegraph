## MODIFIED Requirements

### Requirement: The page presents the sellable catalog as two cards

The page SHALL present one card for each plan the catalog has not retired, in the catalog's
price-ascending order. The plan the catalog marks as featured SHALL be the one the page emphasizes;
the page SHALL NOT choose an emphasis of its own.

The caller's current plan SHALL be identified as current and SHALL NOT be offered for purchase.
Where the plan is priced per billing term, "current" SHALL mean the plan **and** the term the caller
holds. Another term of the held plan SHALL NOT be identified as current. A caller holding a
**retired** plan SHALL have it identified as their current plan even though it is not among the
cards offered for sale.

#### Scenario: The cards are the plans not retired

- **WHEN** the page renders
- **THEN** it shows a card for each plan the catalog has not retired, in price-ascending order, and
  none for a retired plan

#### Scenario: The free plan is shown but not purchasable

- **WHEN** the page renders
- **THEN** the free plan appears as a card, and it offers no purchase action

#### Scenario: Retiring a plan changes the page without editing it

- **WHEN** a plan is marked retired in the catalog
- **THEN** the page stops offering it, with no change to the page's rendering code

#### Scenario: A grandfathered holder still sees what they hold

- **WHEN** a caller holding a retired plan opens the page
- **THEN** their plan is named as their current plan and is not offered for purchase

#### Scenario: The current plan is not purchasable

- **WHEN** the caller's current plan is among the cards and the term they hold is selected
- **THEN** it is marked as current, offers no purchase action, and links to where the subscription
  is managed and cancelled

#### Scenario: Another term of the held plan is not called current

- **WHEN** a subscriber selects a term of their plan other than the one they hold
- **THEN** the card does not say it is their current plan

## ADDED Requirements

### Requirement: A subscriber can switch the held plan's billing term

On the held plan's card, selecting a term other than the one held SHALL offer to switch to it. The
offer SHALL state that the new term takes effect from the next renewal, with the date where it is
known, and that nothing is charged when switching. Choosing it SHALL send the subscriber to the
provider to approve the change, or schedule it at once where the provider needs no approval.

A switch that is scheduled SHALL be shown on the card of the pending term, with the date it takes
effect, and the held term's card SHALL offer to keep the held term, which undoes it.

A subscription pending cancellation or past due SHALL NOT be offered a switch, and its card SHALL
state why. A **complimentary** plan (granted by hand, billed by nobody) SHALL NOT be offered a
switch or a cancellation, and its card SHALL say it is complimentary and until when.

A switch SHALL NOT be started by the address. Selecting a term, from a link or a tab, only
displays it.

#### Scenario: Selecting another term offers a switch

- **WHEN** a monthly subscriber selects the quarterly term on their plan's card
- **THEN** the card offers to switch to quarterly billing, says it takes effect at the next renewal,
  and says nothing is charged today

#### Scenario: Switching goes to the provider for approval

- **WHEN** the subscriber chooses to switch and the provider requires approval
- **THEN** they are sent to the provider's approval page for the revised subscription

#### Scenario: A scheduled switch is shown and can be undone

- **WHEN** a switch to quarterly is scheduled and the subscriber views the plans
- **THEN** the quarterly tab says it starts on the renewal date, and the monthly tab offers to keep
  monthly billing

#### Scenario: A cancelled subscription is not offered a switch

- **WHEN** a subscriber whose subscription is pending cancellation selects another term
- **THEN** no switch is offered and the card states when the plan ends

#### Scenario: A complimentary plan is not offered a switch

- **WHEN** a caller holding a complimentary plan selects any term of it
- **THEN** no switch is offered and the card says the plan is complimentary and until when

#### Scenario: A failed switch changes nothing

- **WHEN** starting the switch fails
- **THEN** the subscriber is told, stays on the page, and their subscription is unchanged
