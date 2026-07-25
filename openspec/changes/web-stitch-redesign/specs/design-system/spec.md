## MODIFIED Requirements

### Requirement: Semantic design tokens drive all styling

`apps/web` SHALL define a design-token layer of CSS custom properties for color, typography,
spacing, radius, elevation, and motion, and every UI surface SHALL derive its styling from those
**semantic** tokens rather than hard-coded color, size, or font literals. Rebranding SHALL be
achievable by changing token values in one location without editing component styles.

The token layer SHALL carry the values of the product's visual reference: an indigo accent with a
lighter companion stop for gradients, a four-step surface-container ramp for layered panels, a
display type role distinct from the body role, an uppercase label role, and a spacing scale whose
steps match the reference's rhythm.

#### Scenario: Components reference tokens, not literals

- **WHEN** a primitive or screen is styled
- **THEN** its colors, radii, and spacing come from design tokens (`var(--color-*)` etc.) and not
  from inline hex/px literals

#### Scenario: Rebrand by token edit

- **WHEN** the accent token value is changed in the token layer
- **THEN** every accent-styled element updates without changes to component code

#### Scenario: Container edges are soft, control edges are legible

- **WHEN** a decorative container edge (card, panel, divider) and an interactive control edge
  (input, secondary button) are rendered in the same theme
- **THEN** the container edge is a soft hairline carrying no contrast requirement, while the
  control edge meets the 3:1 non-text contrast minimum that lets its boundary be identified

#### Scenario: Layered surfaces come from the container ramp

- **WHEN** a panel is nested on another panel
- **THEN** each level's background is a distinct step of the surface ramp, not an ad-hoc color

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
