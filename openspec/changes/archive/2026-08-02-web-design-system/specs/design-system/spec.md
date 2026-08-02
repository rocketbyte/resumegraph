## ADDED Requirements

### Requirement: Semantic design tokens drive all styling

`apps/web` SHALL define a design-token layer of CSS custom properties for color, typography,
spacing, radius, elevation, and motion, and every UI surface SHALL derive its styling from those
**semantic** tokens rather than hard-coded color, size, or font literals. Rebranding SHALL be
achievable by changing token values in one location without editing component styles.

#### Scenario: Components reference tokens, not literals

- **WHEN** a primitive or screen is styled
- **THEN** its colors, radii, and spacing come from design tokens (`var(--color-*)` etc.) and not
  from inline hex/px literals

#### Scenario: Rebrand by token edit

- **WHEN** the accent token value is changed in the token layer
- **THEN** every accent-styled element updates without changes to component code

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

`apps/web` SHALL provide a reusable set of token-styled primitives — at minimum Button, Input,
Textarea, Field, Card, Badge, Alert/Toast, Spinner, Dropzone, Avatar, Tabs, Dialog, and
ThemeToggle — that later redesign surfaces compose. Interactive primitives SHALL expose a visible
focus indicator, be keyboard operable, honor disabled/loading/invalid states where applicable,
and respect `prefers-reduced-motion`.

#### Scenario: Primitives are keyboard and focus accessible

- **WHEN** a user tabs to an interactive primitive
- **THEN** it shows a visible focus indicator and can be activated by keyboard

#### Scenario: Reduced motion is respected

- **WHEN** the user's OS requests reduced motion
- **THEN** primitive transitions are disabled or reduced to non-motion changes

### Requirement: Existing tailoring screen is re-skinned without behavior change

The current tailoring flow (intake, interview, review, auth control) SHALL be re-skinned onto the
tokens and primitives, and the superseded bespoke styles SHALL be removed, while its behavior and
state transitions remain unchanged.

#### Scenario: Flow behavior is preserved after re-skin

- **WHEN** the re-skinned tailoring flow runs intake → interview → review
- **THEN** the same states and transitions occur as before, now rendered via the design system
