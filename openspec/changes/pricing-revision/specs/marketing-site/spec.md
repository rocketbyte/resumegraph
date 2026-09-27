# marketing-site (delta)

## MODIFIED Requirements

### Requirement: The commercial site publishes the affiliate programme's terms

The system SHALL serve a public page describing the affiliate programme, reachable without
authentication and linked from the primary navigation of every page on the commercial site.

The page SHALL state:

- the **rate for each kind of purchase** a referral makes — a monthly subscription, a longer
  subscription term, and credits;
- **for how long** commission is paid on a referral's purchases (a number of months from the first
  purchase), and that it is not paid for life;
- the **attribution window**: how many days after first following the link a purchase counts, and
  that a purchase outside it earns nothing;
- the **payout conditions**: commission is earned on money kept (net of refunds and chargebacks),
  held for the refund window before it is payable, paid on a stated schedule above a stated
  minimum, earned only on paid purchases, and not earned on self-referral or on paid search that
  bids on the product's name.

The rates, the duration, the window and the conditions SHALL be one list of terms read by every
place the page states them, so repricing a term is a change in one place.

#### Scenario: A prospective affiliate can read the terms before committing

- **WHEN** a visitor with no session opens the affiliate page
- **THEN** it states the rate for each kind of purchase, the months commission is paid for, the
  attribution window in days, and the payout conditions

#### Scenario: The headline cannot contradict the rates

- **WHEN** a commission rate is changed
- **THEN** the headline and the rate cards state the new figure without either being edited

#### Scenario: No lifetime commission is implied

- **WHEN** the page states how long commission is paid
- **THEN** it names a number of months and does not describe the commission as lasting for the
  life of the subscription

#### Scenario: A free sign-up earns nothing

- **WHEN** the page describes what earns commission
- **THEN** it states that only paid purchases do

#### Scenario: The programme is reachable from the menu

- **WHEN** any page of the commercial site is rendered
- **THEN** its primary navigation links the affiliate page
