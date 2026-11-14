## ADDED Requirements

### Requirement: The marketing site shares the app's blue in a soft palette

The marketing site SHALL use the app's primary blue for its brand colour and main actions, and SHALL
colour its feature bands with deep, low-chroma tones around that blue rather than saturated hues.
Text on every band SHALL keep at least 4.5:1 contrast.

#### Scenario: The main action

- **WHEN** a visitor sees "Build a resume with AI"
- **THEN** it is the same blue as the app's primary button

#### Scenario: A feature band

- **WHEN** a visitor scrolls past the feature bands
- **THEN** each is a muted deep tone with white text, not a saturated colour

### Requirement: The hero shows the product's result at a glance

The home hero SHALL state in three steps how the product is used, and its first screen SHALL show a
tailored resume drawn by a real template with an invented sample, beside the posting it was made
for, its match score and what changed. The sample SHALL be labelled as sample data.

#### Scenario: A first-time visitor

- **WHEN** a visitor lands on the home page
- **THEN** they see the three steps beside the main action, and a resume in the Contemporary
  template with its match score

#### Scenario: Another area

- **WHEN** the visitor chooses another tab
- **THEN** that area's screen replaces the resume, and the chosen tab fills with its colour
