## ADDED Requirements

### Requirement: Each plan states its source-additions allowance as data

Every plan in the catalog SHALL carry a **source-additions allowance** as catalog data, beside its
tailoring-run allowance.

The surfaces that present a plan SHALL render that allowance from the catalog. No surface SHALL
state an allowance it decides for itself, and no surface SHALL advertise a capability the product
does not provide.

The free plan's allowance SHALL be sufficient to build an initial career record from a document and
a small number of previous runs, so that a candidate can evaluate the product without paying to give
it their own resume.

#### Scenario: The allowance is catalog data

- **WHEN** a plan is inspected
- **THEN** it carries a source-additions allowance alongside its run allowance

#### Scenario: Every surface reads the same number

- **WHEN** a plan's allowances are shown on the plan card, the settings screen, and the marketing
  pricing section
- **THEN** each renders the value from the catalog

#### Scenario: A free candidate can build a record

- **WHEN** a candidate on the free plan builds their first career record from a document and their
  existing runs
- **THEN** the free allowance covers it
