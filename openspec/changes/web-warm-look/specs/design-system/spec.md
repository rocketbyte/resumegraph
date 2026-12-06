# design-system — Delta

## MODIFIED Requirements

### Requirement: The web app reads as one calm family

`apps/web` SHALL paint its page ground in plain light grey, SHALL draw surfaces,
fills and borders from one neutral scale, and SHALL use the saturated blue accent for primary
actions, links, focus and progress. Colour beyond the accent SHALL carry a stated role: the violet
`spark` hue and the AI gradient mark work the model does, and pastel tiles tell skills apart. Hover and selection in controls SHALL use neutral or accent-tinted fills; the current navigation row SHALL
be marked by the accent mixed lightly into the surface, with accent-ink text. The interface face
SHALL be Nunito on a compact scale (13px small text, 15px body, 22px page titles), and a text field
SHALL stay 16px on a phone. Controls SHALL share one soft radius scale (8px, 10px, 12px, 16px, 20px),
cards SHALL be outlined by a light hairline without a resting shadow, and motion SHALL settle on one
gentle curve, with a springy lift and press on buttons that holds still under reduced motion. Every
page's content SHALL be centred in one shared column, so titles, tools and content start on the same
lines on every page. The marketing site's surfaces and type SHALL NOT change with these neutrals.

A first-use empty screen SHALL say what the section is for and, when starting takes more than one
action, list the steps in order.

#### Scenario: Choosing a view

- **WHEN** the owner switches the applications board to List
- **THEN** the chosen option is a raised segment on a neutral track

#### Scenario: The current page in the sidebar

- **WHEN** the owner is on Applications
- **THEN** its sidebar row has a light accent tint with deep accent text and icon, and hovering
  another row shows a fainter tint

#### Scenario: Starting AI work

- **WHEN** the owner sees the floating Tailor action
- **THEN** it is filled with the AI gradient (accent blue to violet), with white text that clears
  4.5:1 on the gradient's darker stop

#### Scenario: Pressing a button

- **WHEN** the owner presses a button
- **THEN** it dips and springs back, unless they asked for reduced motion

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
