## ADDED Requirements

### Requirement: The story steps arrive from alternating sides

On the home page, each step of the product story SHALL slide and fade into place as it scrolls into view. The first step SHALL come from the left and each following step from the side opposite the one before it. A step's text and its product screen SHALL move together.

The movement SHALL ease to a stop, and a step SHALL be fully opaque and at rest before its centre reaches the centre of the window. The effect SHALL need no script and SHALL NOT change the steps' order, content or final layout.

#### Scenario: Steps alternate sides

- **WHEN** a visitor whose browser supports scroll-driven animation scrolls down through the story
- **THEN** the first and third steps come in from the left, and the second and fourth from the right

#### Scenario: Text and screen arrive together

- **WHEN** a step is part-way through its entrance
- **THEN** its text and its product screen are offset to the same side by the same distance

#### Scenario: A step is at rest when it is read

- **WHEN** a step's centre reaches the centre of the window
- **THEN** its text and screen are fully opaque and in their final position

#### Scenario: A link opens a step directly

- **WHEN** a visitor opens the page at a step's own address, such as `#tailoring`
- **THEN** that step's heading is fully visible and at rest

#### Scenario: Spanish page

- **WHEN** a visitor scrolls through the story on the Spanish home page
- **THEN** the steps arrive in the same way as on the English page

### Requirement: The story is complete without its motion

The story's steps SHALL be visible, in their final position and in order whenever the entrance does not run. The entrance SHALL NOT run for a visitor who prefers reduced motion.

#### Scenario: Reduced motion

- **WHEN** a visitor who prefers reduced motion opens the home page
- **THEN** every step is fully visible and in place, and none of them moves or fades on scroll

#### Scenario: No support for scroll-driven animation

- **WHEN** the page opens in a browser without scroll-driven animation
- **THEN** every step is fully visible and in place

#### Scenario: Scripting is off

- **WHEN** the page is opened with scripting disabled
- **THEN** every step can be read, and the entrance still runs where the browser supports it

### Requirement: The story's motion never widens the page

While any step is entering, the page SHALL NOT scroll sideways or become wider than the window, at any supported screen size.

#### Scenario: Phone

- **WHEN** a visitor scrolls through the story on a window 360 pixels wide
- **THEN** the page is never wider than the window, and nothing can be scrolled sideways

#### Scenario: Desktop

- **WHEN** a visitor scrolls through the story on a window 1440 pixels wide
- **THEN** no horizontal scrollbar appears
