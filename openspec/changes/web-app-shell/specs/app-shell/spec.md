## ADDED Requirements

### Requirement: Authenticated shell provides persistent navigation

When a user is signed in, the app SHALL present a persistent navigation shell with a top bar
(brand, theme toggle, account menu) and a sidebar linking the primary sections — Dashboard,
Resumes, Cover letters, and Preferences — with the active section indicated. The shell SHALL be
responsive, collapsing the sidebar into a drawer on narrow viewports.

#### Scenario: Signed-in user sees the shell navigation

- **WHEN** an authenticated user opens the app
- **THEN** the sidebar shows Dashboard, Resumes, Cover letters, and Preferences with the current
  section marked active

#### Scenario: Navigation collapses on narrow viewports

- **WHEN** the viewport is narrow
- **THEN** the sidebar collapses into a drawer reachable from the top bar

### Requirement: Auth gate routes signed-out and signed-in users

The app SHALL show the signed-out entry experience to unauthenticated users and the navigation
shell to authenticated users, deciding based on live authentication state, and SHALL show a
resolving state while authentication is being determined. An authenticated request that returns
401 SHALL return the user to the signed-out entry rather than a dead end.

#### Scenario: Signed-out shows the entry page

- **WHEN** no user is authenticated
- **THEN** the app renders the entry experience and not the shell

#### Scenario: Signed-in shows the shell

- **WHEN** a user is authenticated
- **THEN** the app renders the navigation shell

#### Scenario: Expired session falls back to entry

- **WHEN** an owner-scoped request returns 401
- **THEN** the app returns the user to the signed-out entry experience

### Requirement: Section routing

The shell SHALL route between the Dashboard, Resumes, Cover letters, and Preferences sections
without full page reloads, and SHALL redirect unknown paths to the Dashboard.

#### Scenario: Selecting a section routes to it

- **WHEN** the user selects a sidebar section
- **THEN** the shell renders that section's content without a full page reload

#### Scenario: Unknown path redirects

- **WHEN** the user navigates to an unrecognized path
- **THEN** the app redirects to the Dashboard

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
