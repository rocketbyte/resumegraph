# design-system — Delta

## MODIFIED Requirements

### Requirement: A buddy shows what the app is doing

The web application SHALL show its buddy, Avo, an animated avocado, only where it coaches: the
tailoring wizard (thinking while a posting is analysed, at the coaching question, working and
celebrating while the resume is written) and the interview coach (its welcome, its question,
and writing the resume). Empty states, errors, money, the resume editor and small icons SHALL NOT
show the buddy; an empty state SHALL show its section's icon instead. The buddy SHALL be inline
SVG animated by CSS on transform and opacity only, SHALL add no request or dependency, SHALL be
hidden from assistive technology unless it stands alone with a label, and SHALL hold still under
`prefers-reduced-motion: reduce`.

#### Scenario: An empty screen

- **WHEN** a screen has nothing to list yet
- **THEN** its section's icon sits above the empty state's title, the words explain what to do,
  and no buddy is shown

#### Scenario: A long wait

- **WHEN** a tailoring run is analysing a posting or writing the resume
- **THEN** the buddy is thinking or working beside the caption that is announced

#### Scenario: The interview coach

- **WHEN** the interview coach asks a question
- **THEN** Avo asks it from a speech bubble, and takes notes once the candidate starts answering

#### Scenario: A failed run

- **WHEN** a tailoring run fails
- **THEN** the failure screen shows the error and the way forward, without the buddy

#### Scenario: Reduced motion

- **WHEN** the operating system requests reduced motion
- **THEN** the buddy shows its mood's pose without animating
