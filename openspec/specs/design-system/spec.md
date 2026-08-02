# design-system Specification

## Purpose

TBD - created by archiving change web-design-system. Update Purpose after archive.

## Requirements

### Requirement: Semantic design tokens drive all styling

The design system SHALL define its visual decisions as CSS custom properties — color, typography,
spacing, radius, elevation, and motion — with a light default and a dark override, meeting WCAG AA
contrast in both themes, and consumers SHALL style against those semantic tokens rather than raw
values.

The token layer SHALL live in a **workspace library consumable by any application**, so every
surface the product presents renders one brand from one source. Adding a surface SHALL NOT require
copying token values.

#### Scenario: Tokens drive the surfaces

- **WHEN** a component or page is styled
- **THEN** it references semantic tokens rather than raw color, spacing, or type values

#### Scenario: One source serves every surface

- **WHEN** more than one application renders the product's brand
- **THEN** each consumes the same token library, with no duplicated token values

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

`apps/web` SHALL provide a shared set of accessible UI primitives — button, input/textarea with
label and error, card, badge, alert, dialog, tabs, avatar, spinner, dropzone, toast — used by all
screens instead of ad-hoc markup. Every primitive SHALL be keyboard operable, expose the correct
roles and labels to assistive technology, and show a visible focus indicator.

The set SHALL additionally provide the shapes the visual reference relies on: a chat message
bubble that identifies its author, a stepped progress rail, a translucent panel, a circular score
indicator, and a segmented filter control. Iconography SHALL be provided as an inline set rather
than a runtime third-party font request.

#### Scenario: Screens compose primitives

- **WHEN** a screen needs a button, field, or card
- **THEN** it uses the shared primitive rather than raw markup

#### Scenario: Primitives are keyboard accessible

- **WHEN** a user navigates with the keyboard
- **THEN** every interactive primitive is reachable, operable, and shows a focus indicator

#### Scenario: A chat bubble identifies its author to assistive tech

- **WHEN** a chat message is rendered
- **THEN** its author is exposed as text to assistive technology, not conveyed by alignment or
  color alone

#### Scenario: Icons do not depend on a runtime third-party request

- **WHEN** the app renders with no network access to third-party font hosts
- **THEN** icons still render

### Requirement: Existing tailoring screen is re-skinned without behavior change

The current tailoring flow (intake, interview, review, auth control) SHALL be re-skinned onto the
tokens and primitives, and the superseded bespoke styles SHALL be removed, while its behavior and
state transitions remain unchanged.

#### Scenario: Flow behavior is preserved after re-skin

- **WHEN** the re-skinned tailoring flow runs intake → interview → review
- **THEN** the same states and transitions occur as before, now rendered via the design system
