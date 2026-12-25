# design-system — Delta

## ADDED Requirements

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
