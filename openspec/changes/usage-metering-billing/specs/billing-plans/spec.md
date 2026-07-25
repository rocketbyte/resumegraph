## ADDED Requirements

### Requirement: Plan catalog with per-plan run limits

`libs/core` SHALL define a plan catalog mapping each plan id (`free`, `pro`) to a monthly run
limit, as data (changeable without code changes), and SHALL infer the plan-id type from it.

#### Scenario: Plan limits are addressable

- **WHEN** the catalog is read for a known plan id
- **THEN** it yields that plan's monthly run limit

### Requirement: Each user has a plan defaulting to free

Every user SHALL have a plan, defaulting to `free` on first use. The plan SHALL determine the
run cap the meter enforces.

#### Scenario: New users start on free

- **WHEN** a user reserves for the first time
- **THEN** their plan is `free` and its limit governs the cap

### Requirement: Billing port abstracts the provider

`libs/core` SHALL define a `BillingPort` to report metered usage, implemented by a Stripe adapter
in `apps/api`, with a no-op default so dev and the offline test graph need no Stripe key. The
Stripe SDK SHALL appear only in the adapter.

#### Scenario: No-op billing keeps offline runs open

- **WHEN** the API runs with the no-op billing port
- **THEN** runs complete without contacting Stripe

### Requirement: Usage is viewable by the owner

The API SHALL expose the caller's plan and remaining quota via `GET /usage`, returning at least
`plan`, `limit`, `used`, and `remaining` for the current period, scoped to the caller.

#### Scenario: Owner sees their remaining quota

- **WHEN** an authenticated user calls `GET /usage`
- **THEN** it returns their plan, limit, used, and remaining for the current period
