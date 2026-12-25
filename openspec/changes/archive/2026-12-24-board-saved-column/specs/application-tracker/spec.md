# application-tracker — Delta

## ADDED Requirements

### Requirement: Saved jobs open the board, in a short column

Saved SHALL be the board's first column, holding at most five cards by most recent activity; with
more, it SHALL end in a control naming the total that opens the list filtered to Saved. An empty
Saved column SHALL say saved jobs land there and SHALL link to the browser extension where it can
be installed and is not. A new application from the board SHALL start in Applied. At the widest
layout every column SHALL be in view without scrolling sideways.

#### Scenario: A saved job is on the board

- **WHEN** the owner saves a job (from the extension or the app) and opens the board
- **THEN** its card is in the Saved column, the first column

#### Scenario: A long wishlist stays short

- **WHEN** the owner has twelve saved jobs
- **THEN** the Saved column shows the five most recent and a control to show all 12, which opens
  the list filtered to Saved

#### Scenario: An empty Saved column points somewhere

- **WHEN** the owner has no saved jobs and uses a browser that can install the extension
- **THEN** the Saved column says saved jobs land there and links to the extension

#### Scenario: The whole pipeline fits

- **WHEN** the board is shown at 1440px wide beside the open navigation
- **THEN** all seven columns are in view without scrolling sideways
