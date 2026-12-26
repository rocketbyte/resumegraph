# marketing-site (delta)

## ADDED Requirements

### Requirement: The pricing section says what unlimited means

Where a plan's card says "unlimited", the pricing section SHALL state beside the card's list, in
readable text and not behind an asterisk or a link, that it means no monthly limit and what the daily
safety limits are. The figures SHALL come from the catalog. The FAQ and the terms of service SHALL
state the same limits, their purpose, and what happens when the monthly resumes are used, in English
and Spanish.

#### Scenario: A visitor reads Pro's card

- **WHEN** the pricing section is rendered in either language
- **THEN** Pro states 300 matched resumes each month, its unlimited features, and the daily safety
  limits, without the visitor opening anything

#### Scenario: A safety limit changes

- **WHEN** a daily safety limit changes in the catalog
- **THEN** the pricing section and the FAQ state the new figure with no copy edit

#### Scenario: Resumes are never called unlimited

- **WHEN** any page of the commercial site is rendered
- **THEN** no text describes matched resumes as unlimited
