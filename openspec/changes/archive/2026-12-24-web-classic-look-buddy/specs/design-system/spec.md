# design-system — Delta

## ADDED Requirements

### Requirement: The navigation rail keeps the product's classic look

The web application's navigation rail SHALL be drawn with the shared component library's sidebar
but look as the product's classic rail: a surface card inset from the page by the app frame and
`--sidebar-w` wide, the brand mark beside the product name at the display size, the primary action
as an accent pill above two labelled groups separated by a rule, the current destination on the
accent surface, the plan and the account as one card at the foot, and the collapse toggle in the
rail's header beside the brand. Every value SHALL come from the token library.

#### Scenario: The rail on a wide screen

- **WHEN** a signed-in candidate opens any screen on a wide viewport
- **THEN** the rail shows the brand and product name, the "Tailor to a job" pill, the Job search and
  Workspace groups, and the plan-and-account card, drawn from tokens

#### Scenario: The rail collapses from its header

- **WHEN** the candidate activates the toggle in the rail's header
- **THEN** the rail collapses to icons and the toggle stays in its header, under the brand mark

### Requirement: A buddy shows what the app is doing

The web application SHALL show its buddy, an animated avocado, where the candidate waits or has
nothing yet: waving on every empty state, thinking while a posting is analysed or the interview
coach loads, typing while a resume is written, and working while a resume is translated. The buddy
SHALL be inline SVG animated by CSS on transform and opacity only, SHALL add no request or
dependency, SHALL be hidden from assistive technology unless it stands alone with a label, and SHALL
hold still under `prefers-reduced-motion: reduce`.

#### Scenario: An empty screen

- **WHEN** a screen has nothing to list yet
- **THEN** the buddy waves above the empty state's title and the words explain what to do

#### Scenario: A long wait

- **WHEN** a tailoring run is analysing a posting or writing the resume
- **THEN** the buddy is thinking or typing beside the caption that is announced

#### Scenario: The interview coach

- **WHEN** the interview coach asks a question
- **THEN** Avo asks it from a speech bubble, and takes notes once the candidate starts answering

#### Scenario: Reduced motion

- **WHEN** the operating system requests reduced motion
- **THEN** the buddy shows its mood's pose without animating
