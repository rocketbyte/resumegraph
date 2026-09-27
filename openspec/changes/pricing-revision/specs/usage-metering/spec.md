# usage-metering (delta)

## MODIFIED Requirements

### Requirement: Translations draw their own monthly allowance

A translation that calls the model SHALL reserve one unit of a `translation` allowance (Free 5, Starter 50, Pro 100 per month), independent of the tailoring and career-record allowances and never drawing credits. A failed translation SHALL be refunded. The usage view SHALL report the translation allowance.

The allowance SHALL be read from the plan catalog, so that an account's allowance follows a catalog change from its next usage period without a migration.

#### Scenario: The allowance is spent

- **WHEN** the owner has used every translation this month and chooses a language not saved for the current content
- **THEN** the response is 402 `quota_exceeded` with `allowance: translations`, and nothing is translated

#### Scenario: A saved version needs no allowance

- **WHEN** the allowance is spent and the owner chooses a saved, current version
- **THEN** the switch succeeds

#### Scenario: A catalog change reaches the meter

- **WHEN** the Pro translation allowance changes in the catalog
- **THEN** the meter enforces the new allowance and the usage view reports it
