# marketing-site (delta)

## ADDED Requirements

### Requirement: The commercial site publishes the affiliate programme's terms

The system SHALL serve a public page describing the affiliate programme, reachable without
authentication and linked from the primary navigation of every page on the commercial site.

The page SHALL state the attribution window, the rate earned by a referral that converts inside
that window, the rate earned by one that converts outside it, and for how long each is paid.

#### Scenario: A prospective affiliate can read the terms before committing

- **WHEN** a visitor with no session opens the affiliate page
- **THEN** it states each tier's window in days, each tier's rate, the rate after the last window,
  and the duration each is paid for

#### Scenario: The headline cannot contradict the rates

- **WHEN** a commission tier is repriced
- **THEN** the headline and the rate cards state the new figure without either being edited

#### Scenario: The programme is reachable from the menu

- **WHEN** any page of the commercial site is rendered
- **THEN** its primary navigation links the affiliate page

### Requirement: Commission figures are derived from the plan catalog

Any monetary illustration on the affiliate page SHALL be computed from the shared plan catalog
rather than authored as copy, so that a price change moves the illustration with it.

The affiliate page and the pricing page SHALL NOT be able to quote different money for the same
plan.

#### Scenario: A catalog price change reaches the illustration

- **WHEN** a plan's price changes in the catalog
- **THEN** the affiliate page's worked example reflects the new price with no copy edit

#### Scenario: The illustration names the plan it is computed from

- **WHEN** the worked example is rendered
- **THEN** it identifies the plan and billing term whose price it is derived from

### Requirement: The page states the programme's current operating reality

The affiliate page SHALL describe the arrangement as it currently operates. It SHALL NOT describe a
partner dashboard, a self-serve link generator, or real-time reporting that the system does not
provide.

While the product is not charging for subscriptions, the page SHALL say so, because a commission
expressed as a percentage of payments is worth nothing until payments are taken.

#### Scenario: No unbuilt affiliate tooling is described

- **WHEN** the page describes how an affiliate joins and is tracked
- **THEN** it describes only mechanisms that exist, and promises no dashboard or self-serve link
  generation

#### Scenario: The billing state is disclosed

- **WHEN** billing is not enabled for subscriptions
- **THEN** the affiliate page states that no commission accrues yet
