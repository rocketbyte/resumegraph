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

An article SHALL be written as an article: prose in titled sections that answers the question a
reader arrived with, before it presents the rules as reference. The rules SHALL follow the
explanation rather than open the page — a page that opens with a rule list reads as a
specification, which is not what somebody arriving from a search came to read.

#### Scenario: Each article carries the date it was last written

- **WHEN** an article is rendered
- **THEN** it shows the date it was last updated, in the reader's language, and publishes that same
  date as its structured `datePublished` and `dateModified`

#### Scenario: The article answers before it references

- **WHEN** an article is rendered
- **THEN** its prose sections appear before the verbatim rule list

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

### Requirement: A claim about the world is cited, or it is not published

An article MAY carry evidence from outside the product. Where it does, every such passage SHALL be
supported by a named source with a resolvable address, and that source SHALL be shown to the
reader.

Absence of external evidence SHALL be the default. An article SHALL NOT be padded with
unattributed assertion in order to appear substantial.

Published articles SHALL be consistent with one another and with the rules they publish. An article
SHALL NOT argue against a rule printed on the same page, characterise a widely held belief as false,
or contradict another article — a reader arrives to decide what to do, and a site arguing with
itself does not help them do it.

Where evidence and a rule sit at different points on the same question, the article SHALL present
the guidance a reader can act on rather than adjudicate between them. Adjusting a rule remains the
rulebook's business, not the article's.

Sources SHALL be identical across languages: a study does not change with the language it is read
about in, and two lists would drift.

Where an article describes the environment a candidate is applying into — how employers screen, or
what they are required to disclose — it SHALL reflect the current year's practice and law, and
SHALL cite a source from that year. Guidance about hiring goes stale on a schedule that guidance
about writing does not.

#### Scenario: Context is cited

- **WHEN** an article carries a passage of external evidence
- **THEN** at least one named source with a resolvable address is published with it

#### Scenario: An article with nothing to cite carries no context

- **WHEN** an article has no external evidence to offer
- **THEN** it publishes the rules and what the product does, and no unattributed claim

#### Scenario: Articles do not argue with themselves

- **WHEN** the published articles are read together
- **THEN** none disputes a rule printed alongside it, asserts that a common belief is false, or
  contradicts another article

#### Scenario: Claims about current hiring practice are current

- **WHEN** an article states how employers screen candidates now, or what they must disclose
- **THEN** it cites a source from the year it describes

#### Scenario: The same sources in every language

- **WHEN** an article's sources are compared across languages
- **THEN** they are the same sources

### Requirement: An article states only what the product does

Where an article describes the product's own behaviour, it SHALL describe behaviour the product
has. An article SHALL NOT recommend a practice the system does not apply, nor claim the product
performs a step it does not.

#### Scenario: The closing claim matches the product

- **WHEN** an article states what the product does about its dimension
- **THEN** that statement describes behaviour the system implements
