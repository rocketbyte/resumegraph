# design-system — Delta

## ADDED Requirements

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
