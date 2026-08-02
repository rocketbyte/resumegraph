## MODIFIED Requirements

### Requirement: Section routing

The shell SHALL route between Documents, Tailor to Job, Cover letters, and Settings without full
page reloads, and SHALL redirect unknown paths to Documents.

The shell SHALL additionally treat **plan selection as an addressable destination**: a dedicated
path SHALL present the plan selection surface over the section beneath it, and leaving that surface
SHALL return the user to where they were rather than to a default section. The path SHALL accept a
parameter naming a single catalog entry.

#### Scenario: Selecting a section routes to it

- **WHEN** the user selects a sidebar section
- **THEN** the shell renders that section's content without a full page reload

#### Scenario: Unknown path redirects

- **WHEN** the user navigates to an unrecognized path
- **THEN** the app redirects to Documents

#### Scenario: The plan surface has its own address

- **WHEN** the user navigates to the plan selection path
- **THEN** the plan selection surface is presented over the current section

#### Scenario: Dismissing the plan surface returns the user

- **WHEN** the user dismisses the plan selection surface
- **THEN** the shell returns to the view that was beneath it, without a full page reload

### Requirement: Auth gate routes signed-out and signed-in users

The app SHALL show the signed-out entry experience to unauthenticated users and the navigation
shell to authenticated users, deciding based on live authentication state, and SHALL show a
resolving state while authentication is being determined. An authenticated request that returns
401 SHALL return the user to the signed-out entry rather than a dead end.

The gate SHALL preserve the destination the user originally requested across authentication, and
SHALL deliver the user to it once the shell is shown. The requested destination SHALL be captured
once per session start, so that a later change of authentication state cannot send a user back to
a destination they have already left. A user who is already authenticated on arrival SHALL reach
the same destination as one who authenticates on arrival.

#### Scenario: Signed-out shows the entry page

- **WHEN** no user is authenticated
- **THEN** the app renders the entry experience and not the shell

#### Scenario: Signed-in shows the shell

- **WHEN** a user is authenticated
- **THEN** the app renders the navigation shell

#### Scenario: Expired session falls back to entry

- **WHEN** an owner-scoped request returns 401
- **THEN** the app returns the user to the signed-out entry experience

#### Scenario: The requested destination survives sign-in

- **WHEN** an unauthenticated user requests a specific destination and then authenticates
- **THEN** the shell delivers them to that destination rather than the default section

#### Scenario: An already-authenticated arrival reaches the same destination

- **WHEN** an authenticated user arrives directly at a specific destination
- **THEN** the shell delivers them to that destination

#### Scenario: A delivered destination is not re-applied

- **WHEN** the user navigates away from the destination they were delivered to and authentication
  state is re-reported
- **THEN** they are not returned to that destination

## ADDED Requirements

### Requirement: Plan selection is a single shared surface

The app SHALL present plan selection in exactly one surface, shown as a modal over the current
view, and every entry point that offers to change or buy a plan SHALL open that same surface. A
second, differently-shaped list of the same catalog SHALL NOT be presented elsewhere in the app.

The surface SHALL present each subscription plan and each one-time product from the catalog, in
the catalog's price-ascending order, each showing its name, tagline, price, billing cadence, and
what it includes, with the catalog's featured plan visually emphasized and recurring charges
distinguishable from single charges.

The caller's current plan SHALL be identified as current and SHALL NOT be offered for purchase.
The surface SHALL be dismissible without making any purchase.

#### Scenario: Every entry point opens the same surface

- **WHEN** the user chooses to change plan from any entry point in the app
- **THEN** the same plan selection surface is presented

#### Scenario: Plans are presented cheapest first

- **WHEN** the plan selection surface is presented
- **THEN** the plans appear in the catalog's price-ascending order

#### Scenario: Each plan states who it is for and what it includes

- **WHEN** a plan is presented
- **THEN** its name, tagline, price, cadence, and inclusions are shown from the catalog

#### Scenario: The featured plan is emphasized

- **WHEN** the catalog marks a plan as featured
- **THEN** that plan is presented with visible emphasis over the others

#### Scenario: Recurring and one-time are distinguishable

- **WHEN** the surface presents subscription plans alongside one-time products
- **THEN** each entry states whether it is a recurring charge or a single charge

#### Scenario: The current plan is not purchasable

- **WHEN** the caller's current plan is presented
- **THEN** it is marked as current and offers no purchase action

#### Scenario: Dismissing buys nothing

- **WHEN** the user dismisses the surface
- **THEN** no checkout is started and the caller's plan is unchanged

### Requirement: A plan named in the address is selected and pursued

When the address names a single purchasable catalog entry, the app SHALL act on that choice rather
than ask for it again: it SHALL start a checkout for that entry and send the user to the provider's
approval flow without requiring a further selection.

The app SHALL do so only when the entry is purchasable, only when the caller does not already hold
it, and only once per arrival. When the caller's entitlements are not yet known, the app SHALL wait
rather than decide. When the address names no usable entry, the surface SHALL open with nothing
selected, which SHALL NOT be presented as an error.

A failure to start the checkout SHALL leave the surface usable and SHALL state that nothing was
charged.

#### Scenario: A named plan goes straight to approval

- **WHEN** a signed-in user arrives at the plan address naming a purchasable plan they do not hold
- **THEN** a checkout is started for that plan and they are sent to the provider's approval flow

#### Scenario: A plan the caller already holds is not re-purchased

- **WHEN** the address names the caller's current plan
- **THEN** no checkout is started and the surface shows that plan as current

#### Scenario: An unknown or non-purchasable entry opens the surface

- **WHEN** the address names an entry that is unknown or cannot be purchased
- **THEN** the surface opens with nothing selected and reports no error

#### Scenario: The decision waits for entitlements

- **WHEN** the address names a plan and the caller's current plan is not yet known
- **THEN** no checkout is started until it is known

#### Scenario: Checkout is started once per arrival

- **WHEN** the plan surface is presented more than once for a single arrival
- **THEN** at most one checkout is started

#### Scenario: A failed start says nothing was charged

- **WHEN** starting the checkout fails
- **THEN** the surface remains usable and states that nothing was charged
