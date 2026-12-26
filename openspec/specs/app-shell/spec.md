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

On wide viewports the sidebar SHALL additionally be **collapsible to an icon rail**, so that a
candidate who knows the destinations can give the width back to the screen they came for. The
**expanded** sidebar SHALL be unchanged by this: a candidate who never collapses it SHALL see what
they saw before.

The sidebar SHALL link only to sections that exist. Sections that are not built SHALL NOT appear
as navigation entries.

#### Scenario: Signed-in user sees the shell navigation

- **WHEN** an authenticated user opens the app
- **THEN** the sidebar shows Documents, Tailor to Job, Cover letters, and Settings with the
  current section marked active

#### Scenario: Navigation collapses on narrow viewports

- **WHEN** the viewport is narrow
- **THEN** the sidebar collapses into a drawer reachable from the top bar

#### Scenario: The sidebar can be reduced to an icon rail

- **WHEN** a candidate collapses the sidebar on a wide viewport
- **THEN** the sidebar narrows to a rail of icons and the space it gave up is taken by the content
  beside it

#### Scenario: Expanded is exactly what it was

- **WHEN** the sidebar is expanded
- **THEN** its width, spacing, type and active-section treatment are unchanged from before it could
  collapse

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

The shell SHALL route the primary sections — Documents, Tailor to Job, Cover letters, Global
resume, and Settings — and SHALL redirect an unknown path to the landing section.

The shell SHALL additionally route the **plan selection page** at its own address, rendering it as
a routed screen like any other section rather than as an overlay on the section beneath it. The
shell SHALL NOT hold the catalog, an emphasis rule, or any purchase behavior of its own; it routes
to the page and owns nothing about what the page presents.

The plan selection address SHALL be reachable while signed in, SHALL survive authentication when a
signed-out visitor arrives at it, and SHALL be a normal history entry so that leaving it goes back
to where the user came from.

#### Scenario: Sections are routed

- **WHEN** a user navigates to a primary section
- **THEN** the shell renders that section

#### Scenario: An unknown path redirects to the landing section

- **WHEN** a user navigates to a path the shell does not know
- **THEN** they are redirected to the landing section

#### Scenario: Plan selection is a routed screen

- **WHEN** the plan selection address is opened
- **THEN** the shell renders the plan selection page as a routed screen, not as an overlay

#### Scenario: The shell owns nothing about the catalog

- **WHEN** the shell renders
- **THEN** it presents no plan, price, or purchase control of its own

#### Scenario: The address survives sign-in

- **WHEN** a signed-out visitor arrives at the plan selection address and authenticates
- **THEN** they arrive at the plan selection page rather than the landing section

#### Scenario: Leaving goes back

- **WHEN** a user opens plan selection from a section and then leaves it
- **THEN** they return to the section they came from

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

The landing section for a signed-in user SHALL be **Applications** when the account has at least one
non-archived application that is not closed, and the document library otherwise; while that is
being determined, the shell SHALL show its loading state rather than either section. An address
naming a section SHALL always open that section. The shell SHALL NOT present a separate dashboard.
Unknown paths SHALL redirect to the document library. Nothing the removed dashboard carried may be
lost: the primary create action SHALL remain reachable from the shell chrome, and the plan and
remaining quota SHALL remain visible in the sidebar and on the plan screen.

Documents SHALL list the user's saved work as cards showing role, recency, status, and match score
where known, and SHALL show a guiding empty state with a start action when there is none. No card
SHALL expose resume text or interview answers.

#### Scenario: Signing in lands on the documents library

- **WHEN** an authenticated user with no active application opens the app root
- **THEN** the document library is shown, and no dashboard section exists in the navigation

#### Scenario: Signing in during a job search lands on Applications

- **WHEN** an authenticated user with an active application opens the app root
- **THEN** the Applications section is shown

#### Scenario: An explicit address wins

- **WHEN** a user with an active application opens the document library's address
- **THEN** the document library is shown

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

### Requirement: The shell's bar carries the current screen's actions

The application shell's top bar SHALL provide a place for the **current screen's own primary
actions**, so that a screen with actions does not have to draw a second bar of its own above its
content.

The actions SHALL be presented before the account controls, which belong to the shell rather than
to the screen.

A screen with no actions SHALL leave no gap where they would be.

A screen SHALL supply its actions without every screen between it and the shell having to carry
them: a screen that has none SHALL need no knowledge of the mechanism.

Actions rendered outside a shell — in a test, or a standalone surface — SHALL be rendered in place
rather than discarded, so that a screen's controls cannot silently disappear when it is mounted
somewhere unexpected.

#### Scenario: A screen's actions appear in the shell's bar

- **WHEN** a screen supplies primary actions
- **THEN** they appear in the shell's top bar, before the account controls, and the screen draws no
  bar of its own

#### Scenario: A screen without actions leaves no gap

- **WHEN** a screen supplies no actions
- **THEN** the bar shows no empty space where they would be

#### Scenario: Actions survive being rendered outside the shell

- **WHEN** a screen supplying actions is rendered without a shell around it
- **THEN** its actions are rendered in place rather than dropped

### Requirement: A collapsed sidebar keeps every destination named

When the sidebar is collapsed, each navigation entry SHALL retain an **accessible name** naming the
section it leads to. The label SHALL leave the screen; it SHALL NOT leave the accessibility tree.

Content that is prose rather than a destination — the plan chip, the per-section counts — MAY be
withdrawn entirely when collapsed, and SHALL return when the sidebar is expanded.

The collapsed state SHALL be conveyed to assistive technology by the control that toggles it,
rather than only by the sidebar's appearance.

#### Scenario: A collapsed entry is still named

- **WHEN** the sidebar is collapsed
- **THEN** every navigation entry still exposes the name of its section, and no entry is an
  unlabelled icon

#### Scenario: Prose is withdrawn, not renamed

- **WHEN** the sidebar is collapsed
- **THEN** the plan chip and the section counts are absent rather than truncated, and expanding
  restores them

#### Scenario: The toggle reports the state it produces

- **WHEN** the toggle control is read by assistive technology
- **THEN** it reports whether the sidebar is currently expanded or collapsed

### Requirement: The sidebar's width is remembered on the device

The collapsed-or-expanded choice SHALL persist across reloads on that device, and SHALL default to
**expanded** when nothing has been chosen.

It SHALL be stored locally rather than on the account, because the useful answer differs between a
candidate's laptop and their desktop.

Storage being unavailable SHALL NOT break the shell: the sidebar SHALL apply the choice for the
session and continue.

#### Scenario: The choice survives a reload

- **WHEN** a candidate collapses the sidebar and reloads
- **THEN** it is still collapsed

#### Scenario: A candidate who has never chosen sees the sidebar expanded

- **WHEN** no choice has been stored
- **THEN** the sidebar is expanded

#### Scenario: Unavailable storage degrades to the session

- **WHEN** local storage cannot be written
- **THEN** the sidebar still collapses and expands for the current session, and the shell renders
  normally

### Requirement: Collapsing is reachable by control and by keyboard

The shell SHALL offer a **control** that toggles the sidebar, placed where it is present on every
authenticated screen, and SHALL additionally accept a **keyboard shortcut** for the same action.

The control SHALL exist independently of the shortcut, so the feature is discoverable without
knowing it — and so a collapsed sidebar is always escapable.

The shortcut SHALL NOT fire while the candidate is typing into a field.

#### Scenario: The sidebar toggles from a control

- **WHEN** a candidate operates the toggle in the top bar
- **THEN** the sidebar collapses, and operating it again expands it

#### Scenario: The sidebar toggles from the keyboard

- **WHEN** a candidate presses the shortcut
- **THEN** the sidebar collapses, and pressing it again expands it

#### Scenario: The shortcut does not steal a keystroke

- **WHEN** a candidate types the shortcut's key while focus is in a text field
- **THEN** the character is typed and the sidebar does not move

#### Scenario: A collapsed sidebar is never a trap

- **WHEN** the sidebar is collapsed on any authenticated screen
- **THEN** the control that expands it is present on that screen

### Requirement: The shell adds no dependency to collapse

The collapsing sidebar SHALL be built from the design system already in the repository. It SHALL
NOT introduce a CSS framework, a component library, or an icon package, and SHALL NOT increase the
shipped bundle.

A single width token SHALL carry the collapsed and expanded measurements, so that every consumer of
that token — the shell grid, the narrow-viewport drawer, the editor's layout — follows without
being told separately.

#### Scenario: No dependency is added

- **WHEN** the change is applied
- **THEN** the project's dependencies are unchanged

#### Scenario: One token carries the width

- **WHEN** the sidebar collapses
- **THEN** the layout beside it follows from the same width token, with no second width declared
  elsewhere

### Requirement: The sidebar shows the plan as a compact usage line

The sidebar SHALL present the plan as one line of the account card: a usage indicator, the plan
name, the remaining allowance, and an upgrade action that is visible without opening anything.
Activating the line SHALL show the plan's details — the usage meter, any bought resumes, and when
the allowance returns, as a date — with a link to the plans, and SHALL list what the plan includes without
a monthly limit. The indicator SHALL warn when a tenth of the allowance or less is left, and never
later than at one. When the monthly allowance is spent and bought
resumes remain, the line SHALL report the bought balance rather than an empty allowance. When the
sidebar is collapsed, the usage indicator SHALL remain and SHALL open the same details.

#### Scenario: Upgrade is one click away

- **WHEN** the sidebar is expanded
- **THEN** an upgrade action leading to the plans is visible in the plan line

#### Scenario: A bought balance is reported in the line

- **WHEN** the allowance is spent and the account holds bought resumes
- **THEN** the plan line reports the bought balance

#### Scenario: A collapsed rail still reports usage

- **WHEN** the sidebar is collapsed
- **THEN** the usage indicator is shown and opens the plan's details

#### Scenario: What is left of 300

- **WHEN** a Pro account with 212 resumes left opens the plan line
- **THEN** it reads 212 of 300 left, the date they return, and the unlimited features

#### Scenario: Running low

- **WHEN** a Pro account has 30 resumes left
- **THEN** the usage indicator warns, and nothing is blocked

### Requirement: The sidebar groups the job search above the workspace

The sidebar SHALL present a **Job search** group between the primary Tailor action and the
Workspace group, as a labelled group for assistive technology. The group SHALL open with
**Applications**. Further job-search sections SHALL join this group only when they are built.

#### Scenario: Applications is in the Job search group

- **WHEN** a signed-in user views the sidebar
- **THEN** a Job search group sits above Workspace and contains Applications

#### Scenario: The group is announced as a group

- **WHEN** a screen reader reaches the Job search entries
- **THEN** they are announced as belonging to the Job search group

### Requirement: Applications is a routed section that owns its sub-paths

The shell SHALL route to the Applications section and to each application's page without a full
page reload, and the Applications entry SHALL be the one marked current for the section path and
every path beneath it.

#### Scenario: An application's page marks Applications current

- **WHEN** the user opens an application's page
- **THEN** Applications is the only sidebar entry marked current
