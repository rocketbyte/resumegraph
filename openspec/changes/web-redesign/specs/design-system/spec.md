# design-system — Delta

## MODIFIED Requirements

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
