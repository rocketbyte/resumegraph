## ADDED Requirements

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

## MODIFIED Requirements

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

### Requirement: Section routing

The shell SHALL route between Documents, Tailor to Job, Cover letters, and Settings without full
page reloads, and SHALL redirect unknown paths to Documents.

#### Scenario: Selecting a section routes to it

- **WHEN** the user selects a sidebar section
- **THEN** the shell renders that section's content without a full page reload

#### Scenario: Unknown path redirects

- **WHEN** the user navigates to an unrecognized path
- **THEN** the app redirects to Documents
