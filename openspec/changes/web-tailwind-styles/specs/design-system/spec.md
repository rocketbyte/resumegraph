# design-system — Delta

## ADDED Requirements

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
