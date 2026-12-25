# marketing-site — Delta

## ADDED Requirements

### Requirement: The home page shows the whole product

The home page SHALL present the board, reminders, calendar, tailoring, cover letters and assessments
in that order, each with a screenshot of the product and its text in the static HTML.

#### Scenario: Without scroll animation

- **WHEN** a browser lacks scroll-driven animation or the reader asks for reduced motion
- **THEN** every chapter's words and image are visible in a stacked page

### Requirement: Sample data is marked and invented

Every product image SHALL show one invented candidate and invented companies, and SHALL be marked as
sample data.

#### Scenario: The Accepted card

- **WHEN** the board image shows a card in Accepted
- **THEN** the image is marked as sample data and no outcome is promised in the copy beside it

### Requirement: Images stay inside a budget

Every image SHALL declare its dimensions and alternative text. Images below the hero SHALL load
lazily, and the home page's images SHALL total at most 1 MB.

#### Scenario: An image over budget

- **WHEN** a build holds a hero image over 120 KB
- **THEN** the marketing test suite fails

### Requirement: Starting needs no account

Every primary call to action on the home page SHALL open a route that works without an account.

#### Scenario: The hero

- **WHEN** a visitor presses the hero's primary action
- **THEN** they reach `/try/tailor` without signing up
