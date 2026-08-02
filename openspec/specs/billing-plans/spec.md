# billing-plans Specification

## Purpose

TBD - created by archiving change usage-metering-billing. Update Purpose after archive.

## Requirements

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

### Requirement: Each user has a plan defaulting to free

Every user SHALL have a plan, defaulting to `free` on first use. The plan SHALL determine the
run cap the meter enforces.

#### Scenario: New users start on free

- **WHEN** a user reserves for the first time
- **THEN** their plan is `free` and its limit governs the cap

### Requirement: Usage is viewable by the owner

The API SHALL expose the caller's plan and remaining quota via `GET /usage`, returning at least
`plan`, `limit`, `used`, and `remaining` for the current period, scoped to the caller.

#### Scenario: Owner sees their remaining quota

- **WHEN** an authenticated user calls `GET /usage`
- **THEN** it returns their plan, limit, used, and remaining for the current period

### Requirement: Entitlement grants are data, held separately from advertised inclusions

Each subscription plan SHALL declare the entitlements it grants as a machine-readable set, separate
from the human-readable `includes` list. A grant SHALL be readable by any feature that gates on it.

A grant MAY be declared before the feature that reads it exists, so a pricing decision can be
recorded once. Such a grant SHALL NOT appear in the plan's `includes`, because `includes` is what
the product advertises and the product does not advertise what it cannot yet do.

#### Scenario: A plan's grants are addressable

- **WHEN** the catalog is read for a plan id
- **THEN** it yields the set of entitlements that plan grants

#### Scenario: An unimplemented grant is not advertised

- **WHEN** a plan grants an entitlement no shipped feature reads
- **THEN** that entitlement is absent from the plan's advertised inclusions

### Requirement: Provider plan identifiers are configuration, not catalog data

The plan catalog SHALL NOT contain any payment provider's plan, product, or price identifier. The
mapping from a catalog plan id to a provider plan identifier SHALL be runtime configuration
resolved by the payment adapter.

#### Scenario: The domain layer holds no provider identifier

- **WHEN** the plan catalog is inspected
- **THEN** it contains no provider plan, product, or price identifier

#### Scenario: Environments differ by configuration alone

- **WHEN** the same build runs against a test merchant account and a live one
- **THEN** only the configured provider plan identifiers differ, and the catalog is identical

### Requirement: The catalog exposes a price-ascending order

The catalog SHALL expose subscription plans and one-time products in an order derived from price,
cheapest first, so that every surface presenting them presents the same sequence. The order SHALL
be derived from the catalog's own price values rather than from the order in which entries are
declared, so that adding or reordering an entry cannot change what a surface shows.

#### Scenario: Plans are ordered cheapest first

- **WHEN** the ordered plan list is read
- **THEN** the plans appear in ascending order of price

#### Scenario: Ordering survives a declaration change

- **WHEN** a plan is declared in a different position in the catalog
- **THEN** the ordered list is unchanged, because it is derived from price

#### Scenario: Every catalog entry appears exactly once

- **WHEN** the ordered plan list is read
- **THEN** it contains every plan in the catalog, and each of them once

### Requirement: A checkout intent can be parsed from untrusted parameters

`libs/core` SHALL provide a framework-free way to turn caller-supplied parameters into a validated
selection of one catalog entry — either a subscription plan or a one-time product — or into no
selection at all.

Parameters that do not name a catalog entry SHALL yield no selection. Parameters naming both a plan
and a product SHALL yield no selection, because the caller's intent is then unknown. A plan that
cannot be purchased SHALL yield no selection. No parsed selection SHALL carry anything beyond a
catalog identifier — never an amount, a caller identity, or a provider reference.

Yielding no selection SHALL NOT be an error condition: it means the caller expressed no usable
choice, which is a valid state for a surface that also works with nothing chosen.

#### Scenario: A known plan is selected

- **WHEN** parameters name a purchasable plan in the catalog
- **THEN** the result is a subscription selection for that plan

#### Scenario: A known one-time product is selected

- **WHEN** parameters name a one-time product in the catalog
- **THEN** the result is a one-time selection for that product

#### Scenario: An unknown identifier selects nothing

- **WHEN** parameters name an identifier that is not in the catalog
- **THEN** the result is no selection, and no error is raised

#### Scenario: An ambiguous request selects nothing

- **WHEN** parameters name both a plan and a one-time product
- **THEN** the result is no selection

#### Scenario: A non-purchasable plan selects nothing

- **WHEN** parameters name the free plan
- **THEN** the result is no selection, because free is not purchasable

#### Scenario: A selection carries only a catalog identifier

- **WHEN** a selection is produced
- **THEN** it identifies a catalog entry and carries no amount, caller identity, or provider
  reference

### Requirement: The catalog advertises only capabilities that ship

A plan's advertised inclusions SHALL name only capabilities the product actually has.

The designer's inclusion line SHALL remain accurate now that the designer also formats the
document: it SHALL NOT claim a capability the editor lacks, and SHALL NOT imply free-form design
control, since typeface, ink and size are chosen from curated sets and layout is not editable.

Plans SHALL NOT be differentiated by formatting: every plan has the designer and its formatting,
and `template_export` continues to gate only the export.

#### Scenario: The designer's inclusion line stays true

- **WHEN** the catalog is read
- **THEN** the inclusion naming the designer describes editable templates with a locked layout,
  and claims no free-form design control

#### Scenario: Formatting is not sold separately

- **WHEN** the catalog is read
- **THEN** no plan advertises formatting as an entitlement, and no plan lacks it

### Requirement: An entitlement is enforced where it can be enforced

A capability sold as an entitlement SHALL be checked before it is delivered. `template_export`
SHALL gate the **export** of a designed document — and SHALL NOT gate choosing a template or
editing one, which are not exports.

Where the capability is delivered entirely in the browser, the check SHALL be presented honestly
as a product boundary: an account without the entitlement SHALL be told what unlocks it and routed
to the plan it is sold on, rather than being shown a control that silently does nothing.

#### Scenario: An entitled account can export

- **WHEN** an account on a plan granting `template_export` exports a designed resume
- **THEN** the export proceeds

#### Scenario: An unentitled account is routed to the plan, not blocked silently

- **WHEN** an account without the entitlement attempts to export
- **THEN** it is told which plan includes it and offered the way to get it

#### Scenario: Editing is not gated

- **WHEN** an account without the entitlement opens the designer
- **THEN** it can choose a template, edit the document, and save
