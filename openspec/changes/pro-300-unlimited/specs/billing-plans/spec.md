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

### Requirement: The catalog advertises only capabilities that ship

The catalog's advertised inclusions SHALL name only capabilities the product actually provides, and
SHALL state a cap wherever one is enforced rather than describing an allowance as unlimited. A
plan's tagline SHALL NOT name a capability at all.

An inclusion MAY say "unlimited" only for work that carries no monthly limit on that plan. Where a
safety limit against automated use still applies to it, that limit SHALL be catalog data and SHALL be
stated wherever the plan is sold, beside the claim.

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

### Requirement: Credits are sold at a unit price in a chosen quantity

The catalog SHALL define resume credits as **unit prices by quantity band** — each band naming the
smallest quantity it applies from and its unit price — with a minimum and a maximum purchasable
quantity, together with what one credit grants, rather than as a fixed set of bundles. A band's
unit price SHALL be lower than the band before it. The bands SHALL be **$0.50 from 10, $0.40 from 25
and $0.30 from 60**.

The amount for a credit purchase SHALL be the quantity multiplied by the unit price of the band
the quantity falls in, **except that no quantity SHALL cost more than a larger one**: where that
product exceeds the amount of a larger band's smallest quantity, the purchase SHALL cost the lesser
amount. The amount SHALL be computed in exactly one place, from the catalog.

A quantity outside the catalog's bounds, fractional, or not a number SHALL be **refused** rather
than clamped silently into range or defaulted.

A credit SHALL grant what the catalog says it grants — **one matched resume and its cover letter** — SHALL be spent only after an account's
monthly allowance is exhausted, and SHALL NOT expire — unchanged from the behavior the retired
bundles had. Credits already held SHALL keep their value when prices change.

The minimum quantity exists because a payment provider's per-transaction fee can exceed the value
of a very small purchase. It SHALL be catalog data, so that every surface, the intent parser, and
the server enforce one number.

#### Scenario: The amount is unit price times quantity

- **WHEN** an amount is computed for a quantity whose band product is not above any larger band's
  smallest amount
- **THEN** it equals that quantity multiplied by its band's unit price

#### Scenario: The prices at each band

- **WHEN** amounts are computed for 10, 25 and 60 credits
- **THEN** they are $5.00, $10.00 and $18.00

#### Scenario: A smaller quantity never costs more than a larger one

- **WHEN** a quantity's band product exceeds the amount of a larger band's smallest quantity
- **THEN** the purchase costs that smaller amount, so 22 credits cost $10.00, as 25 do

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

### Requirement: A subscription plan is priced per billing term

A sellable subscription plan SHALL define one or more **billing terms**. Each term SHALL declare
the interval it bills over and a price, and the catalog SHALL expose, for each term, both the
**per-month price** and the **amount billed per interval**, so no surface has to derive one from
the other.

Exactly one term SHALL be marked as the default. A plan's **enforced allowance SHALL NOT vary by
term** — a longer term is a different way of paying for the same plan, not a different plan.

Pro SHALL cost $29.95 a month paid monthly, **$19.95 a month paid quarterly ($59.85)** and **$16.95 a
month paid annually ($203.40)**. A surface that shows a term's per-month price SHALL show the amount
billed beside it.

#### Scenario: Each term states both figures

- **WHEN** a plan's billing terms are read
- **THEN** each carries its interval, its per-month price, and the amount billed per interval

#### Scenario: A default term is defined

- **WHEN** a plan's terms are read
- **THEN** exactly one is marked as the default

#### Scenario: The allowance does not vary by term

- **WHEN** the enforced allowance is read for a plan on any of its terms
- **THEN** it is the same value for every term

#### Scenario: Pro's prices

- **WHEN** Pro's terms are read
- **THEN** they bill $29.95 each month, $59.85 every three months and $203.40 each year, and the
  quarterly term is the default

#### Scenario: A from price states what is billed

- **WHEN** a surface says Pro is from $16.95 a month
- **THEN** it states beside it that $203.40 is billed each year

## ADDED Requirements

### Requirement: Plan copy says who a plan is for and what its one limit is

Each plan on sale SHALL be described by one sentence saying who it suits. Pro's inclusions SHALL
begin with its monthly resume figure, followed by what is unlimited, followed by what it shares with
the cheaper plan. The English and Spanish copy SHALL state the same facts in the same order.

#### Scenario: Pro's list

- **WHEN** Pro's inclusions are read in either language
- **THEN** the first states 300 matched resumes each month, and the next four state unlimited cover
  letters, translations, career profile additions and skills assessments

#### Scenario: A plan's sentence

- **WHEN** a plan's tagline is read
- **THEN** it says who the plan suits and names no feature, price or limit
