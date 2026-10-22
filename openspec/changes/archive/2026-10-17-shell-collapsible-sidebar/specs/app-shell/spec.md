## MODIFIED Requirements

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

## ADDED Requirements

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
