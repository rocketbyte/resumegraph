# design-system — Delta

## ADDED Requirements

### Requirement: The web app reads as one calm family

`apps/web` SHALL draw its light theme from one neutral grey scale for grounds, surfaces, fills and
borders, and SHALL reserve the accent colour for primary actions, links, focus and progress.
Hover, selection and the current navigation row SHALL use neutral fills. The interface face SHALL
be Figtree; controls SHALL share one radius scale (6px, 8px, 12px), and cards SHALL be outlined by a
hairline without a resting shadow.

#### Scenario: Choosing a view

- **WHEN** the owner switches the applications board to List
- **THEN** the chosen option is a white raised segment on a neutral track, not a tinted one

#### Scenario: The current page in the sidebar

- **WHEN** the owner is on Applications
- **THEN** its sidebar row is marked by a neutral fill and stronger text, not an accent tint
