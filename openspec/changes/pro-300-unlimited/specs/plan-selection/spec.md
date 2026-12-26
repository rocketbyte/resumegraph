# plan-selection (delta)

## MODIFIED Requirements

### Requirement: An on-demand option prices a quantity the buyer chooses

The page SHALL offer a way to buy resume credits without a subscription, presented alongside the
billing terms, in which the buyer sets **how many** they need.

It SHALL present the catalog's unit prices by quantity band, a control for choosing a quantity
within the catalog's minimum and maximum, and — updating as the quantity changes — the **unit
price that applies**, the **total that will be charged** and **how many credits it grants**. The
total SHALL be computed by the catalog's amount function for the chosen quantity, and SHALL NOT be
authored, stored, or supplied by the client at checkout.

Where a larger quantity costs the same as or less than the chosen one, the page SHALL say so and
offer that quantity, rather than let the buyer pay the same for fewer credits.

The page SHALL state the lowest unit price as "from" that price, next to what the smallest purchase
costs in total, so the lowest price is not mistaken for the entry price.

The page SHALL state what a credit grants, that credits are spent only after any monthly allowance,
and that they do not expire. It SHALL state the minimum purchase where the buyer can encounter it,
rather than silently refusing a smaller quantity.

#### Scenario: The total and the credits follow the quantity

- **WHEN** the buyer changes the chosen quantity
- **THEN** the displayed unit price, total and number of credits granted all update to match

#### Scenario: The total is the catalog's arithmetic

- **WHEN** a total is displayed for a quantity
- **THEN** it equals the catalog's amount for that quantity

#### Scenario: The lowest price is not shown alone

- **WHEN** the page says "from $0.30 a resume"
- **THEN** the smallest purchase, 10 for $5.00, is stated beside it

#### Scenario: The volume price is visible before it is reached

- **WHEN** the on-demand option is presented
- **THEN** it states each band's starting quantity and unit price

#### Scenario: More credits for the same money are offered

- **WHEN** the chosen quantity costs as much as a larger quantity
- **THEN** the page states that the larger quantity costs the same and offers to select it

#### Scenario: The minimum is stated, not enforced silently

- **WHEN** the buyer attempts a quantity below the catalog's minimum
- **THEN** the page states the minimum rather than refusing without explanation

#### Scenario: What a credit is worth is stated where it is sold

- **WHEN** the on-demand option is presented
- **THEN** it states what one credit grants, that credits apply after the monthly allowance, and
  that they do not expire

#### Scenario: The quantity is operable without a pointer

- **WHEN** a keyboard user reaches the quantity control
- **THEN** the quantity can be set and adjusted from the keyboard, and its current value is
  available as text rather than only as a position

## ADDED Requirements

### Requirement: The app says what still works when the resumes run out

When a Pro account has used its monthly resumes, the app SHALL say when they return, that cover
letters, translations, career profile additions and assessments keep working, and what more resumes
cost. A request refused by a safety limit SHALL say when to try again and SHALL NOT offer a purchase.

#### Scenario: The three hundredth resume is used

- **WHEN** a Pro account with no resumes left starts another
- **THEN** the app gives the return date and the credit price, and writing a cover letter stays open

#### Scenario: A safety limit is reached

- **WHEN** a request is refused with `429`
- **THEN** the app says when to try again and shows no upgrade or purchase
