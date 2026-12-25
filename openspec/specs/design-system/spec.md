# design-system Specification

## Purpose

TBD - created by archiving change web-design-system. Update Purpose after archive.

## Requirements

### Requirement: Semantic design tokens drive all styling

The design system SHALL define its visual decisions as CSS custom properties — color, typography,
spacing, radius, elevation, and motion — with a light default and a dark override, meeting WCAG AA
contrast in both themes, and consumers SHALL style against those semantic tokens rather than raw
values.

The web application's tokens SHALL be the theme variables of its component library, generated
from one recorded preset, so the whole visual language can be re-applied or replaced from that
preset without editing components. The marketing site SHALL continue to consume the shared
workspace token library until it is redesigned in a change of its own.

#### Scenario: Tokens drive the surfaces

- **WHEN** a component or page of the web application is styled
- **THEN** it references the theme's semantic variables or the utilities built on them, not raw
  color, spacing, or type values

#### Scenario: The look comes from one preset

- **WHEN** the recorded preset is re-applied to the web application
- **THEN** the theme variables are regenerated and no component needs editing

#### Scenario: Themes are complete

- **WHEN** the dark theme is active
- **THEN** every token used by the surfaces has a dark value meeting AA contrast

### Requirement: Light default with a first-class dark theme

The app SHALL default to a light theme and SHALL provide a dark theme, selected by a
`data-theme` attribute on the document root. Every token that differs between themes SHALL have a
dark override, and all text and interactive states SHALL meet WCAG AA contrast in both themes.

#### Scenario: Light is the baseline

- **WHEN** no explicit preference and no dark OS setting apply
- **THEN** the app renders in the light theme

#### Scenario: Dark theme applies via the root attribute

- **WHEN** `data-theme="dark"` is set on the document root
- **THEN** dark token values apply across the app

### Requirement: Theme preference resolves from choice then OS, and persists

The app SHALL resolve the active theme as: an explicit persisted user choice if present,
otherwise the OS `prefers-color-scheme`, otherwise light. An explicit choice SHALL persist across
reloads. When the preference is "system", the app SHALL update live when the OS setting changes;
when the choice is explicit, OS changes SHALL be ignored. A pre-paint step SHALL apply the
resolved theme before first paint so no incorrect-theme flash occurs.

#### Scenario: Explicit choice wins and persists

- **WHEN** the user selects dark and reloads the page
- **THEN** the app renders dark on load regardless of the OS setting

#### Scenario: System mode tracks the OS live

- **WHEN** the preference is "system" and the OS switches to dark
- **THEN** the app switches to dark without a reload

#### Scenario: No flash of the wrong theme

- **WHEN** a dark-preference user loads the app
- **THEN** the first painted frame is already dark

### Requirement: A UI-free theme controller mediates preference access

The app SHALL expose a theme controller that reads and writes the persisted preference
(`light`/`dark`/`system`), reports the resolved theme, and notifies subscribers of changes,
without requiring consumers to touch `localStorage` or `matchMedia` directly. The theme toggle
control SHALL be the only UI bound to it.

#### Scenario: Controller exposes and updates preference

- **WHEN** a consumer sets the preference through the controller
- **THEN** the persisted value updates and subscribers are notified with the new resolved theme

### Requirement: Accessible primitive component library

`apps/web` SHALL build every screen from an owned, accessible component library — shadcn/ui on Base
UI primitives, kept as source in the repository — rather than ad-hoc markup: buttons, fields with
labels and errors, selects, radio groups, cards, badges, alerts, dialogs, alert dialogs, sheets,
dropdown menus, tabs, toggle groups, tooltips, avatars, skeletons and spinners, empty states,
toasts, and the application sidebar. Every component SHALL be keyboard operable, expose the correct
roles and labels to assistive technology, and show a visible focus indicator.

Shapes the library does not provide — a circular score indicator, a stepped progress rail, a file
drop zone, and a chat message bubble that identifies its author — SHALL be composed from the
library on the same theme. Iconography SHALL be provided as inline components rather than a runtime
third-party request, and fonts SHALL be self-hosted.

The resume builder package SHALL be excluded: the documents it renders SHALL look the same before and
after the library is adopted.

#### Scenario: Screens compose the library

- **WHEN** a screen needs a button, field, menu, dialog or side panel
- **THEN** it uses the library component rather than raw markup or a hand-built equivalent

#### Scenario: Components are keyboard accessible

- **WHEN** a user navigates with the keyboard
- **THEN** every interactive component is reachable, operable, and shows a focus indicator

#### Scenario: A chat bubble identifies its author to assistive tech

- **WHEN** a chat message is rendered
- **THEN** its author is exposed as text to assistive technology, not conveyed by alignment or
  color alone

#### Scenario: Nothing renders from a third-party host

- **WHEN** the app renders with no network access to third-party font or icon hosts
- **THEN** text renders in its fonts and every icon renders

#### Scenario: The resume document is unchanged

- **WHEN** a saved resume is rendered in each template before and after the change
- **THEN** the documents are visually identical

### Requirement: Existing tailoring screen is re-skinned without behavior change

The current tailoring flow (intake, interview, review, auth control) SHALL be re-skinned onto the
tokens and primitives, and the superseded bespoke styles SHALL be removed, while its behavior and
state transitions remain unchanged.

#### Scenario: Flow behavior is preserved after re-skin

- **WHEN** the re-skinned tailoring flow runs intake → interview → review
- **THEN** the same states and transitions occur as before, now rendered via the design system

### Requirement: The web app carries no unused UI code

`apps/web` SHALL NOT keep components, stylesheet rules or translation strings that nothing renders
or calls. When a component stops being used — replaced by the shared component library or removed
from every screen — its source, its CSS rules and its strings SHALL be deleted in the same change.

#### Scenario: A component is replaced

- **WHEN** a screen moves from a legacy component to the shared component library and no other
  screen uses the legacy one
- **THEN** the legacy component, its stylesheet rules and its tests are removed

#### Scenario: A string loses its caller

- **WHEN** no code references a translation key any more
- **THEN** the key is removed from every locale file

### Requirement: One component library, no hand-rolled equivalents

`apps/web` SHALL build its interface from one component library — the shadcn/Base UI components in
`components/ui` — and from established packages for concerns they cover (Tabler for icons, sonner
for toasts, `react-dropzone` for file drops). It SHALL NOT keep a second component API over that
library, nor hand-written implementations of behaviour a library provides (tab keyboard handling,
outside-click dismissal, toast queues). App-specific components with no library equivalent live in
`components/` and are composed from the library.

#### Scenario: A screen needs a dialog, menu or tabs

- **WHEN** a screen needs a dialog, a dropdown menu, a popover or tabs
- **THEN** it uses the component from `components/ui`, not a local implementation

#### Scenario: A screen needs an icon

- **WHEN** a screen shows an icon
- **THEN** it imports the Tabler icon component directly

### Requirement: The web app is styled with utilities

`apps/web` SHALL style its components with Tailwind utilities that read the design tokens. Its only
stylesheets SHALL be `styles.css` (the Tailwind entry) and `theme.css` (the token mapping and theme
animations). A component SHALL NOT import a stylesheet of its own.

#### Scenario: A component needs styling

- **WHEN** a component in `apps/web` needs layout, colour or typography
- **THEN** it uses Tailwind utilities in its markup, not a class targeted by a stylesheet

#### Scenario: A value comes from the design system

- **WHEN** a utility needs a spacing, colour, radius or type value
- **THEN** it reads the design token (for example `gap-(--space-4)`), not a literal

### Requirement: The web app reads as one calm family

`apps/web` SHALL paint its page ground as the product's own (a faint accent light with a graph-paper
dot grid and a soft accent glow), SHALL draw surfaces, fills and borders from one neutral grey scale, and SHALL reserve the accent colour for primary actions, links, focus and progress.
Hover and selection in controls SHALL use neutral fills; the current navigation row SHALL be marked
by the accent mixed lightly into the surface, with accent-ink text. The interface face SHALL
be Figtree; controls SHALL share one radius scale (6px, 8px, 12px), and cards SHALL be outlined by a
hairline without a resting shadow.

#### Scenario: Choosing a view

- **WHEN** the owner switches the applications board to List
- **THEN** the chosen option is a white raised segment on a neutral track, not a tinted one

#### Scenario: The current page in the sidebar

- **WHEN** the owner is on Applications
- **THEN** its sidebar row has a light accent tint with deep accent text and icon, and hovering
  another row shows a fainter tint
