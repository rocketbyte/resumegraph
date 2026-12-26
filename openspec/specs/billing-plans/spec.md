# billing-plans Specification

## Purpose

TBD - created by archiving change usage-metering-billing. Update Purpose after archive.

## Requirements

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

An allowance with no monthly limit SHALL be held as the absence of a number, never as a large one.
Pro SHALL allow **300 matched resumes a month** and SHALL set no monthly limit on cover letters,
resume translations, career profile additions or skills assessments.

The catalog SHALL additionally define **one-time products**, each mapping a product id to a name, a
price, and the number of resume credits it grants. A one-time product SHALL NOT carry a billing
cadence or a monthly limit, and a subscription plan SHALL NOT grant credits.

Each subscription plan SHALL additionally carry a **one-line tagline** stating who the plan is for,
and a **featured flag** marking at most one plan for emphasis. Both are display data read from the
catalog; a surface SHALL NOT decide for itself which plan to emphasize.

The listed inclusions SHALL describe capabilities the product actually provides. A plan SHALL NOT
advertise an unlimited allowance when a monthly cap is enforced, nor name a feature that does not exist.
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

#### Scenario: Pro limits resumes only

- **WHEN** Pro's allowances are read
- **THEN** matched resumes are 300 a month, and cover letters, translations, career profile
  additions and assessments carry no monthly limit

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
SHALL state a monthly or one-time cap wherever one is enforced rather than describing an allowance as unlimited. A
plan's tagline SHALL NOT name a capability at all.

An inclusion MAY say "unlimited" only for work that carries no monthly limit on that plan. A daily
limit against automated use MAY still apply to it. That limit SHALL NOT be catalog data and SHALL NOT be stated where the
plan is sold (`api-protection`), and no inclusion SHALL claim that no limit of any kind exists.

This rule SHALL bind **every price-bearing claim** the catalog supports, including a term's saving
and a credit purchase's total: both are arithmetic over catalog prices and SHALL be derived, so
that a price change cannot leave a false claim behind on any surface.

#### Scenario: Inclusions name only shipping capabilities

- **WHEN** a plan's advertised inclusions are read
- **THEN** every capability named is one the product provides

#### Scenario: An enforced cap is stated, never called unlimited

- **WHEN** a plan with an enforced limit is advertised
- **THEN** the limit is stated and the allowance is not described as unlimited

#### Scenario: An unlimited claim is checked against the catalog

- **WHEN** an inclusion in any language says "unlimited" about work that has a monthly limit on
  that plan
- **THEN** the catalog's checks fail

#### Scenario: A granted-but-unbuilt entitlement is not advertised

- **WHEN** a plan grants an entitlement nothing reads yet
- **THEN** that entitlement does not appear in the plan's advertised inclusions

#### Scenario: Price-bearing claims are derived

- **WHEN** a saving or a purchase total is presented
- **THEN** it is computed from catalog prices rather than authored as text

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

### Requirement: The catalog names the tailoring operation in the product's word for it

The plan catalog's advertised inclusions SHALL describe the metered operation using the same
noun the product's commercial and in-product surfaces use for it. The catalog is rendered
verbatim by both the public pricing page and the in-app plan picker, so a word chosen here is
the word a buyer reads in both places — and a catalog that names the operation differently from
the page selling it presents two products.

The guards that hold the catalog honest SHALL NOT be keyed to that noun where they can be keyed
to something stabler. The check that no plan advertises an unlimited allowance for a capped
operation SHALL be decided by the operation's limit in the catalog. Where it must name the noun, the
noun SHALL be updated with the copy, so the guard cannot silently stop matching the lines it exists
to police.

#### Scenario: The advertised operation and the page agree on its name

- **WHEN** a plan's inclusions and the public pricing page are read together
- **THEN** both name the metered operation with the same noun

#### Scenario: The allowance guard still finds the line after a wording change

- **WHEN** an inclusion's wording changes but its leading figure does not
- **THEN** the guard that matches the advertised allowance against the enforced cap still finds
  and checks that line

#### Scenario: The unlimited-claim guard tracks the noun

- **WHEN** the noun naming the metered operation changes in the catalog
- **THEN** the guard forbidding an unlimited claim about a capped operation names the new noun,
  and a line claiming an unlimited allowance for it still fails

### Requirement: Plans state their assessment allowance

Each plan on sale SHALL state its assessment allowance in `includes`, built from the number the
meter enforces: a count on Free, and "unlimited" only on a plan with no cap.

#### Scenario: The free card

- **WHEN** the plan catalog renders Free
- **THEN** it states three assessments, granted once

### Requirement: Plan copy says who a plan is for and what its one limit is

Each plan on sale SHALL be described by one sentence saying who it suits. Pro's inclusions SHALL
begin with its monthly resume figure, followed by what is unlimited, followed by what it shares with
the cheaper plan. The English and Spanish copy SHALL state the same facts in the same order.

#### Scenario: Pro's list

- **WHEN** Pro's inclusions are read in either language
- **THEN** the first states 300 matched resumes each month, and the next five state unlimited cover
  letters, translations, career profile additions, skills assessments and downloads

#### Scenario: A plan's sentence

- **WHEN** a plan's tagline is read
- **THEN** it says who the plan suits and names no feature, price or limit
