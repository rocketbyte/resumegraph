# app-shell Specification

## Purpose

TBD - created by archiving change web-app-shell. Update Purpose after archive.

## Requirements

### Requirement: Authenticated shell provides persistent navigation

When a user is signed in, the app SHALL present a persistent navigation shell with a top bar and a
sidebar carrying the brand,
the plan, and icon-labelled links to the primary sections — Documents, Tailor to Job, Cover letters, and
Settings — with the active section indicated by both an icon treatment and a background, not by
color alone. The shell SHALL be responsive, collapsing the sidebar into a drawer on narrow
viewports.

The sidebar SHALL link only to sections that exist. Sections that are not built SHALL NOT appear
as navigation entries.

#### Scenario: Signed-in user sees the shell navigation

- **WHEN** an authenticated user opens the app
- **THEN** the sidebar shows Documents, Tailor to Job, Cover letters, and Settings with the
  current section marked active

#### Scenario: Navigation collapses on narrow viewports

- **WHEN** the viewport is narrow
- **THEN** the sidebar collapses into a drawer reachable from the top bar

#### Scenario: Active section is not indicated by color alone

- **WHEN** a section is active
- **THEN** its nav entry differs from the others in more than hue

#### Scenario: Exactly one section is ever current

- **WHEN** any route in the app is open, including one whose path is a sub-path of another
  section's path
- **THEN** exactly one nav entry is marked current, and the entry marked current is the one whose
  section the route actually belongs to

#### Scenario: No navigation entry leads nowhere

- **WHEN** the sidebar is rendered
- **THEN** every entry routes to an implemented section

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

### Requirement: Dashboard landing with primary action and quota

The Dashboard SHALL present a primary action to tailor a resume, a summary of the user's plan and
remaining monthly quota sourced from the usage endpoint, and a recent-activity area that shows an
empty state when there is no history yet.

#### Scenario: Dashboard shows the tailor action and quota

- **WHEN** the Dashboard renders for a signed-in user
- **THEN** it shows a "tailor a resume" action and the user's plan with remaining runs

#### Scenario: Quota fetch failure degrades gracefully

- **WHEN** the usage summary cannot be fetched
- **THEN** the Dashboard still renders with a neutral placeholder and a retry, not a blank screen

### Requirement: Not-yet-built sections show honest empty states

Sections whose functionality is delivered by later changes SHALL render a branded empty state
with a clear next action rather than a broken or dead link.

#### Scenario: Resumes and Cover letters show empty states before their features land

- **WHEN** the user opens a section not yet implemented
- **THEN** the app shows a branded empty state with guidance, not an error or blank route

### Requirement: Account menu exposes identity and sign-out

The top bar account menu SHALL show the signed-in user's identity and provide sign-out and a link
to Preferences.

#### Scenario: Account menu signs the user out

- **WHEN** the user opens the account menu and chooses sign out
- **THEN** the session ends and the app returns to the signed-out entry

### Requirement: The top bar adapts to whether the user is inside a document

The top bar SHALL carry the library-level controls — search and the primary create action —
alongside the account cluster on the listing screens. When the user is **inside a single
document**, it SHALL instead reduce to a single way back out to the library, so the bar does not
offer to start new work while the user is in the middle of some.

Exactly **one** way back out SHALL be offered on those routes: the bar's control replaces any
in-page back link rather than duplicating it, and the create action SHALL likewise appear once per
screen. The top bar SHALL NOT present a control with no feature behind it.

#### Scenario: Inside a document the bar collapses to a way back

- **WHEN** the user is in the tailoring flow or viewing a saved document
- **THEN** the bar shows a link back to the library and neither search nor the create action

#### Scenario: On the library the bar carries search and create

- **WHEN** the user is on a listing screen
- **THEN** the bar shows search and the primary create action, and no back link

#### Scenario: The way back is offered once, not twice

- **WHEN** a document screen renders
- **THEN** exactly one back-to-library control is present on the page

#### Scenario: Appearance stays reachable

- **WHEN** the user opens the account menu
- **THEN** the appearance control is available there

### Requirement: Sidebar identifies the signed-in user and the size of each section

The sidebar SHALL show who is signed in, and SHALL group the workspace links under a labelled
heading with the account's plan and remaining quota pinned below them.

Where a section's size is known, its nav row SHALL show that **real count**. A count SHALL be
derived from the owner-scoped summary listings only — never from resume text, answers, or letter
bodies — and a count that cannot be loaded SHALL be **omitted rather than shown as zero**, since a
false zero reads as "you have nothing" when the truth is "we do not know".

The signed-in identity SHALL be drawn from the account profile. The system SHALL NOT display a
name, job title, or role it does not hold; where the profile carries only an email, the displayed
name SHALL be a derivation of that email and nothing further SHALL be asserted about the person.

#### Scenario: Nav rows carry real counts

- **WHEN** the owner has saved documents and cover letters
- **THEN** each of those nav rows shows the actual number of items

#### Scenario: A failed count is omitted, not zeroed

- **WHEN** a section's listing fails to load
- **THEN** that row shows no count at all, and other rows' counts are unaffected

#### Scenario: No invented identity

- **WHEN** the profile carries an email but no name or job title
- **THEN** the sidebar shows a name derived from that email and does not display a job title

#### Scenario: Label and count are announced separately

- **WHEN** a nav row with a count is read by assistive technology
- **THEN** the section name and the count are announced as distinct parts, not run together

### Requirement: Documents is the landing section

The document library SHALL be the landing section for a signed-in user, and the shell SHALL NOT
present a separate dashboard. Unknown paths SHALL redirect there. Nothing the removed dashboard
carried may be lost: the primary create action SHALL remain reachable from the shell chrome, and
the plan and remaining quota SHALL remain visible in the sidebar and on the plan screen.

Documents SHALL list the user's saved work as cards showing role, recency, status, and match score
where known, and SHALL show a guiding empty state with a start action when there is none. No card
SHALL expose resume text or interview answers.

#### Scenario: Signing in lands on the documents library

- **WHEN** an authenticated user opens the app root
- **THEN** the document library is shown, and no dashboard section exists in the navigation

#### Scenario: Unknown path redirects to Documents

- **WHEN** the user navigates to an unrecognized path
- **THEN** the app redirects to the document library

#### Scenario: The create action survives the removal

- **WHEN** the user is on any listing screen
- **THEN** an action to start a new tailored resume is present in the shell chrome

#### Scenario: Quota stays visible and recoverable

- **WHEN** the usage lookup fails
- **THEN** the plan screen renders a retry rather than a blank panel, and no screen is left
  showing a stale or invented quota

#### Scenario: Documents lists real work without widening exposure

- **WHEN** the user has previous runs
- **THEN** each is a card with its role, recency, status, and score where known, and none exposes
  resume text or interview answers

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
