## MODIFIED Requirements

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
