# billing-plans (delta)

## MODIFIED Requirements

### Requirement: Plan catalog with per-plan run limits

`libs/core` SHALL define a plan catalog mapping each subscription plan id to a monthly run limit
**and to the display metadata the account screen needs — a plan name, a price, a billing cadence,
and the list of what the plan includes** — as data (changeable without code changes), and SHALL
infer the plan-id type from it. The run limit SHALL have exactly one definition, which the meter
and the display both read.

The catalog SHALL additionally define **one-time products**, each mapping a product id to a name, a
price, and the number of resume credits it grants. A one-time product SHALL NOT carry a billing
cadence or a monthly limit, and a subscription plan SHALL NOT grant credits.

Each subscription plan SHALL additionally carry a **one-line tagline** stating who the plan is for,
and a **featured flag** marking at most one plan for emphasis. Both are display data read from the
catalog; a surface SHALL NOT decide for itself which plan to emphasize.

The listed inclusions SHALL describe capabilities the product actually provides. A plan SHALL NOT
advertise an unlimited allowance when a cap is enforced, nor name a feature that does not exist.
A tagline SHALL state positioning only and SHALL NOT claim a capability, because a claim outside
`includes` escapes the rule that governs claims.

**Every allowance figure an inclusion states SHALL be rendered from the catalog number the meter
enforces** — the run limit, the global-resume additions and the translations — in the catalog's
own inclusions and in every locale's copy. No surface SHALL type an allowance figure, so that
changing an allowance in the catalog changes every sentence that states it.

Prices in the catalog are the amounts the product charges. A price SHALL NOT be published for a
plan or product that cannot be purchased, and the free plan SHALL be the absence of a subscription
rather than a zero-amount one.

#### Scenario: Plan limits are addressable

- **WHEN** the catalog is read for a known plan id
- **THEN** it yields that plan's monthly run limit

#### Scenario: Plan display metadata is addressable

- **WHEN** the catalog is read for a known plan id
- **THEN** it yields that plan's name, tagline, price, cadence, and inclusions

#### Scenario: The advertised allowance matches the enforced cap

- **WHEN** a plan's inclusions state a monthly resume allowance
- **THEN** that number is the same limit the meter enforces for the plan

#### Scenario: An allowance change reaches every locale

- **WHEN** a plan's run limit, global-resume additions or translations change in the catalog
- **THEN** every inclusion stating that allowance, in every locale, states the new number with no
  copy edit

#### Scenario: One-time products are addressable

- **WHEN** the catalog is read for a known one-time product id
- **THEN** it yields that product's name, price, and the number of credits it grants

#### Scenario: The free plan is not a purchasable subscription

- **WHEN** a checkout is attempted for the free plan
- **THEN** it is refused, because free is the absence of a subscription

#### Scenario: At most one plan is featured

- **WHEN** the catalog is read
- **THEN** no more than one subscription plan is marked featured

#### Scenario: A tagline makes no capability claim

- **WHEN** a plan's tagline is read
- **THEN** it describes who the plan suits and names no feature absent from that plan's inclusions

### Requirement: Credits are sold at a unit price in a chosen quantity

The catalog SHALL define resume credits as **unit prices by quantity band** — each band naming the
smallest quantity it applies from and its unit price — with a minimum and a maximum purchasable
quantity, together with what one credit grants, rather than as a fixed set of bundles. A band's
unit price SHALL be lower than the band before it.

The amount for a credit purchase SHALL be the quantity multiplied by the unit price of the band
the quantity falls in, **except that no quantity SHALL cost more than a larger one**: where that
product exceeds the amount of a larger band's smallest quantity, the purchase SHALL cost the lesser
amount. The amount SHALL be computed in exactly one place, from the catalog.

A quantity outside the catalog's bounds, fractional, or not a number SHALL be **refused** rather
than clamped silently into range or defaulted.

A credit SHALL grant what the catalog says it grants, SHALL be spent only after an account's
monthly allowance is exhausted, and SHALL NOT expire — unchanged from the behavior the retired
bundles had. Credits already held SHALL keep their value when prices change.

The minimum quantity exists because a payment provider's per-transaction fee can exceed the value
of a very small purchase. It SHALL be catalog data, so that every surface, the intent parser, and
the server enforce one number.

#### Scenario: The amount follows the quantity's band

- **WHEN** an amount is computed for a quantity whose band product is not above any larger band's
  smallest amount
- **THEN** it equals that quantity multiplied by its band's unit price

#### Scenario: A smaller quantity never costs more than a larger one

- **WHEN** a quantity's band product exceeds the amount of a larger band's smallest quantity
- **THEN** the purchase costs that smaller amount

#### Scenario: The amount never decreases as the quantity grows

- **WHEN** amounts are computed for every quantity from the minimum to the maximum
- **THEN** each amount is greater than or equal to the amount for any smaller quantity

#### Scenario: An out-of-range quantity is refused

- **WHEN** a quantity below the minimum or above the maximum is supplied
- **THEN** it is refused, and no purchase of a clamped or default quantity is produced

#### Scenario: A non-integer quantity is refused

- **WHEN** a fractional or non-numeric quantity is supplied
- **THEN** it is refused

#### Scenario: The minimum is catalog data

- **WHEN** the minimum purchasable quantity is read
- **THEN** it comes from the catalog rather than from a surface or a server constant

#### Scenario: Credits keep their existing behavior

- **WHEN** an account holds credits, including credits bought before a price change
- **THEN** they are spent only after the monthly allowance and they do not expire
