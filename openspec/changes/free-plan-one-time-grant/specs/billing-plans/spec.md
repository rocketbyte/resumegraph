# billing-plans (delta)

## MODIFIED Requirements

### Requirement: Plan catalog with per-plan run limits

`libs/core` SHALL define a plan catalog mapping each subscription plan id to a run limit
**and to the display metadata the account screen needs — a plan name, a price, a billing cadence,
and the list of what the plan includes** — as data (changeable without code changes), and SHALL
infer the plan-id type from it. The run limit SHALL have exactly one definition, which the meter
and the display both read.

Each plan SHALL state whether its allowances **renew**. A paid plan's allowances renew each month;
the free plan's do not — they are a one-time grant. An inclusion stating an allowance SHALL say
which: a monthly allowance "each month", the free grant as the account's to use at any time. No sentence
SHALL describe the free plan's allowance as monthly.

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
- **THEN** it yields that plan's run limit and whether it renews

#### Scenario: Plan display metadata is addressable

- **WHEN** the catalog is read for a known plan id
- **THEN** it yields that plan's name, tagline, price, cadence, and inclusions

#### Scenario: The advertised allowance matches the enforced cap

- **WHEN** a plan's inclusions state a resume allowance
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

#### Scenario: Free's allowance is not advertised as monthly

- **WHEN** the free plan's inclusions are read, in any locale
- **THEN** no allowance line says it renews, and each says it is the account's to use at any time
