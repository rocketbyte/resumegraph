# design-system — Delta

## MODIFIED Requirements

### Requirement: The web app reads as one calm family

`apps/web` SHALL paint its page ground as the product's own (a faint accent light with a graph-paper
dot grid and a soft accent glow), SHALL draw surfaces, fills and borders from one soft neutral grey
scale, and SHALL use the saturated accent for primary actions, links, focus and progress. Colour
beyond the accent SHALL carry a stated role: the violet `spark` hue and the AI gradient mark work
the model does. Hover and selection in controls SHALL use neutral fills; the current navigation
row SHALL be marked by the accent mixed lightly into the surface, with accent-ink text. The
interface face SHALL be Plus Jakarta Sans, a crisp geometric sans, with slate text and a deep, calm accent blue; controls SHALL share one soft radius scale (6px, 8px, 10px, 14px,
16px), cards SHALL be outlined by a light hairline without a resting shadow, and motion SHALL
settle on one gentle curve. Every page's content SHALL be centred in one shared column, so titles, tools
and content start on the same lines on every page.

#### Scenario: The interface face

- **WHEN** any screen of the app renders
- **THEN** its text is set in Plus Jakarta Sans and documents keep their serif

#### Scenario: Choosing a view

- **WHEN** the owner switches the applications board to List
- **THEN** the chosen option is a white raised segment on a neutral track, not a tinted one

#### Scenario: The current page in the sidebar

- **WHEN** the owner is on Applications
- **THEN** its sidebar row has a light accent tint with deep accent text and icon, and hovering
  another row shows a fainter tint

#### Scenario: Starting AI work

- **WHEN** the owner sees the floating Tailor action
- **THEN** it is filled with the AI gradient (accent blue to violet), with white text that clears
  4.5:1 on the gradient's darker stop

#### Scenario: A wide window

- **WHEN** the owner moves from Applications to Documents on a wide window
- **THEN** the title, the tools and the content keep the same left and right edges

#### Scenario: Moving between pages

- **WHEN** the owner goes from Applications to Settings, Career profile or Assessments
- **THEN** the title, the line under it and the first content start at the same place on each

#### Scenario: Choosing the appearance

- **WHEN** the owner opens the account menu
- **THEN** Light, Dark and System are one row of icon buttons, the current one raised, each
  announced by its name
