# design-system — Delta

## ADDED Requirements

### Requirement: The web app reads as one calm family

`apps/web` SHALL draw its light theme from one neutral grey scale for grounds, surfaces, fills and
borders, and SHALL reserve the accent colour for primary actions, links, focus and progress.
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
