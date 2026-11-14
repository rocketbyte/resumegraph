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
