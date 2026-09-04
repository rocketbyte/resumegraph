# marketing-site (delta)

## ADDED Requirements

### Requirement: The commercial site publishes the product's résumé rulebook

The site SHALL publish the résumé standards the product writes to, as articles reachable without
authentication in every language the site serves, and linked from the primary navigation.

The section SHALL be named for what a reader is looking for rather than for its source: the
navigation entry and the section's own heading SHALL read as a blog, while the articles state that
their content is the product's rulebook.

The section's landing page SHALL list every article, each with enough of a summary to choose
between them.

Each article SHALL correspond to one dimension of the rulebook and SHALL state the rules of that
dimension together with the reason each is applied.

#### Scenario: A visitor can read the standards the product applies

- **WHEN** a visitor with no session opens an article
- **THEN** it states the rules of one dimension, each with its rationale

#### Scenario: The landing page lists the articles

- **WHEN** a visitor opens the section's landing page in either language
- **THEN** it lists every article in that language, each with a summary

#### Scenario: The articles are reachable in both languages

- **WHEN** the site is served in either language
- **THEN** every article exists in that language at its own URL, and is linked from the navigation

### Requirement: Published guidance is generated from the rulebook the system applies

Article content SHALL be rendered from the same rulebook the tailoring pipeline is given. A rule
SHALL be published in the words the rulebook states it in, not paraphrased.

Publication SHALL be exhaustive and closed in both directions: every rule the system applies SHALL
appear, and nothing that is not a rule the system applies SHALL be published as one.

A rule added to or removed from the rulebook SHALL change the published articles without any
edit to them.

#### Scenario: Nothing is published that the system does not apply

- **WHEN** the statements published across all articles are compared with the rulebook
- **THEN** every published statement is a statement the rulebook contains

#### Scenario: Nothing the system applies is left unpublished

- **WHEN** the rulebook is compared with the published articles
- **THEN** every rule appears in exactly one article

#### Scenario: A rulebook change reaches the blog with no copy edit

- **WHEN** a rule is added to the rulebook under an existing dimension
- **THEN** it appears in that dimension's article on the next build

#### Scenario: A translation cannot silently go missing

- **WHEN** a rule has no rendering in a language the site serves
- **THEN** the build or its tests fail rather than publishing that language incomplete

### Requirement: An article states only what the product does

Where an article describes the product's own behaviour, it SHALL describe behaviour the product
has. An article SHALL NOT recommend a practice the system does not apply, nor claim the product
performs a step it does not.

#### Scenario: The closing claim matches the product

- **WHEN** an article states what the product does about its dimension
- **THEN** that statement describes behaviour the system implements
