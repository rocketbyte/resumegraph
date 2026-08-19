## ADDED Requirements

### Requirement: A plan can be retired from sale while remaining enforceable

The catalog SHALL distinguish whether a plan may be **sold** from whether it may be **enforced**. A
plan MAY be retired from sale while every account that holds it keeps it, at its price and its
allowance, until that account changes plan.

A retired plan SHALL remain a complete catalog entry: its limit, its per-operation allowances, and
its entitlement grants SHALL keep resolving exactly as before it was retired. Removing a plan from
the catalog entirely SHALL NOT be how it is retired, because an account still paying for it would
then be enforced on a plan the system no longer knows.

Purchase paths SHALL refuse a retired plan. Enforcement paths SHALL NOT.

#### Scenario: A retired plan is not sellable

- **WHEN** a checkout is attempted for a retired plan
- **THEN** it is refused

#### Scenario: A retired plan still resolves its allowance

- **WHEN** the limit or per-operation allowance of a retired plan is read
- **THEN** it resolves to the same values it had before retirement

#### Scenario: A grandfathered account keeps its allowance

- **WHEN** an account holding a retired plan consumes its allowance
- **THEN** the meter enforces that plan's limit, not the free plan's

#### Scenario: Retirement is a flag, not a deletion

- **WHEN** the catalog is inspected after a plan is retired
- **THEN** the plan is still present, with its limit, allowances and grants intact

### Requirement: A subscription plan is priced per billing term

A sellable subscription plan SHALL define one or more **billing terms**. Each term SHALL declare
the interval it bills over and a price, and the catalog SHALL expose, for each term, both the
**per-month price** and the **amount billed per interval**, so no surface has to derive one from
the other.

Exactly one term SHALL be marked as the default. A plan's **enforced allowance SHALL NOT vary by
term** — a longer term is a different way of paying for the same plan, not a different plan.

#### Scenario: Each term states both figures

- **WHEN** a plan's billing terms are read
- **THEN** each carries its interval, its per-month price, and the amount billed per interval

#### Scenario: A default term is defined

- **WHEN** a plan's terms are read
- **THEN** exactly one is marked as the default

#### Scenario: The allowance does not vary by term

- **WHEN** the enforced allowance is read for a plan on any of its terms
- **THEN** it is the same value for every term

### Requirement: Term savings are derived from catalog prices

`libs/core` SHALL expose a framework-free derivation from a billing term to the saving it
represents against paying monthly over the same span, as **both an amount and a percentage**. No
saving figure SHALL be stored in the catalog or authored on any surface.

The derivation SHALL compare the term's billed amount against the monthly term's price multiplied
by the number of months the term covers. A term that costs the same as or more than paying monthly
SHALL derive **no saving** rather than a zero or negative one presented as a discount.

#### Scenario: The saving is computed, not stored

- **WHEN** the catalog is inspected
- **THEN** it holds no saving amount or percentage as data

#### Scenario: A price change changes the saving

- **WHEN** a term's price or the monthly price changes
- **THEN** the derived saving changes to match, with no other edit

#### Scenario: Both an amount and a percentage are available

- **WHEN** a saving is derived for a term that is cheaper than monthly
- **THEN** the result carries the money saved and the percentage saved

#### Scenario: No saving is claimed where there is none

- **WHEN** a term is not cheaper than paying monthly
- **THEN** the derivation reports no saving

### Requirement: Credits are sold at a unit price in a chosen quantity

The catalog SHALL define resume credits as a **unit price** with a minimum and a maximum
purchasable quantity, together with what one credit grants, rather than as a fixed set of bundles.

The amount for a credit purchase SHALL be the unit price multiplied by the quantity. A quantity
outside the catalog's bounds, fractional, or not a number SHALL be **refused** rather than clamped
silently into range or defaulted.

A credit SHALL grant what the catalog says it grants, SHALL be spent only after an account's
monthly allowance is exhausted, and SHALL NOT expire — unchanged from the behavior the retired
bundles had.

The minimum quantity exists because a payment provider's per-transaction fee can exceed the value
of a very small purchase. It SHALL be catalog data, so that every surface, the intent parser, and
the server enforce one number.

#### Scenario: The amount is unit price times quantity

- **WHEN** an amount is computed for a credit purchase of a given quantity
- **THEN** it equals the catalog's unit price multiplied by that quantity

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

- **WHEN** an account holds credits
- **THEN** they are spent only after the monthly allowance and they do not expire

## MODIFIED Requirements

### Requirement: The catalog exposes a price-ascending order

The catalog SHALL expose subscription plans and one-time products in an order derived from price,
cheapest first, so that every surface presenting them presents the same sequence. The order SHALL
be derived from the catalog's own price values rather than from the order in which entries are
declared, so that adding or reordering an entry cannot change what a surface shows.

Where a plan is priced per billing term, the price used for ordering SHALL be its **default term's
per-month price**, so that ordering does not change when a buyer selects a different term.

The catalog SHALL additionally expose the plans it has **not retired** as their own ordered list, so a
purchase surface can present what may be bought without filtering a list that also contains retired
plans.

#### Scenario: Plans are ordered cheapest first

- **WHEN** the ordered plan list is read
- **THEN** the plans appear in ascending order of price

#### Scenario: Ordering survives a declaration change

- **WHEN** a plan is declared in a different position in the catalog
- **THEN** the ordered list is unchanged, because it is derived from price

#### Scenario: Every catalog entry appears exactly once

- **WHEN** the ordered plan list is read
- **THEN** it contains every plan in the catalog, and each of them once

#### Scenario: Selecting a term does not reorder the catalog

- **WHEN** a plan's non-default term is selected on a surface
- **THEN** the catalog's ordering is unchanged

#### Scenario: The offered list excludes retired plans

- **WHEN** the ordered offered plan list is read
- **THEN** it contains every plan not retired and no retired one

### Requirement: A checkout intent can be parsed from untrusted parameters

`libs/core` SHALL provide a framework-free way to turn caller-supplied parameters into a validated
selection of one catalog entry — either a subscription plan **with a billing term**, or a
**quantity of credits** — or into no selection at all.

A subscription selection SHALL be produced only for a **sellable** plan and a term that plan
defines; when a plan is named without a term, the plan's default term SHALL be used. A credit
selection SHALL be produced only for a quantity within the catalog's bounds.

An unknown plan, a retired plan, an undefined term, or an out-of-range quantity SHALL yield **no
selection**, which is a normal outcome and not an error. Parsing SHALL never produce a selection
the catalog does not define, and SHALL never accept an amount, price, or total from the caller —
amounts are derived from the catalog.

#### Scenario: A plan and term are selected

- **WHEN** parameters name a sellable plan and a term it defines
- **THEN** a selection for that plan and term is produced

#### Scenario: A plan without a term takes its default

- **WHEN** parameters name a sellable plan and no term
- **THEN** a selection for that plan on its default term is produced

#### Scenario: A retired plan yields no selection

- **WHEN** parameters name a plan that is no longer sellable
- **THEN** no selection is produced and no error is raised

#### Scenario: A credit quantity is selected

- **WHEN** parameters name a quantity within the catalog's bounds
- **THEN** a credit selection for that quantity is produced

#### Scenario: An out-of-range quantity yields no selection

- **WHEN** parameters name a quantity outside the catalog's bounds
- **THEN** no selection is produced

#### Scenario: A caller-supplied amount is never honored

- **WHEN** parameters carry a price, amount, or total
- **THEN** it is ignored, and any amount is derived from the catalog

### Requirement: The catalog advertises only capabilities that ship

The catalog's advertised inclusions SHALL name only capabilities the product actually provides, and
SHALL state a cap wherever one is enforced rather than describing an allowance as unlimited. A
plan's tagline SHALL NOT name a capability at all.

This rule SHALL bind **every price-bearing claim** the catalog supports, including a term's saving
and a credit purchase's total: both are arithmetic over catalog prices and SHALL be derived, so
that a price change cannot leave a false claim behind on any surface.

#### Scenario: Inclusions name only shipping capabilities

- **WHEN** a plan's advertised inclusions are read
- **THEN** every capability named is one the product provides

#### Scenario: An enforced cap is stated, never called unlimited

- **WHEN** a plan with an enforced limit is advertised
- **THEN** the limit is stated and the allowance is not described as unlimited

#### Scenario: A granted-but-unbuilt entitlement is not advertised

- **WHEN** a plan grants an entitlement nothing reads yet
- **THEN** that entitlement does not appear in the plan's advertised inclusions

#### Scenario: Price-bearing claims are derived

- **WHEN** a saving or a purchase total is presented
- **THEN** it is computed from catalog prices rather than authored as text
