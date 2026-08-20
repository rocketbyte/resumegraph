## MODIFIED Requirements

### Requirement: Semantic design tokens drive all styling

The design system SHALL define its visual decisions as CSS custom properties — color, typography,
spacing, radius, elevation, and motion — with a light default and a dark override, meeting WCAG AA
contrast in both themes, and consumers SHALL style against those semantic tokens rather than raw
values.

The token layer SHALL live in a **workspace library consumable by any application**, so every
surface the product presents renders one brand from one source. Adding a surface SHALL NOT require
copying token values.

A surface, tint, hairline or ink introduced for one theme SHALL be defined for **both**. A colour
value written into a component stylesheet is defined for one theme only — the theme it was authored
in — and the other theme cannot answer it, so a new surface SHALL be introduced as a token rather
than as a literal.

The completeness of the dark theme SHALL be **checkable without running the app**: a token whose
light value is a pale surface and which the dark theme does not answer SHALL fail the build, rather
than being discovered by looking at a dark screen.

#### Scenario: Tokens drive the surfaces

- **WHEN** a component or page is styled
- **THEN** it references semantic tokens rather than raw color, spacing, or type values

#### Scenario: One source serves every surface

- **WHEN** more than one application renders the product's brand
- **THEN** each consumes the same token library, with no duplicated token values

#### Scenario: Themes are complete

- **WHEN** the dark theme is active
- **THEN** every token used by the surfaces has a dark value meeting AA contrast

#### Scenario: A new pale surface without a dark value fails the build

- **WHEN** a token whose light value is a pale surface is added with no dark-theme value
- **THEN** the build fails and names that token, rather than the omission reaching a dark screen

#### Scenario: A dark value for a token that does not exist fails the build

- **WHEN** the dark theme defines a token the light theme does not
- **THEN** the build fails, rather than the override silently never applying
