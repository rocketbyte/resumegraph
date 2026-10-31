# billing-plans — Delta

## ADDED Requirements

### Requirement: Plans state their assessment allowance

Each plan on sale SHALL state its assessment allowance in `includes`, built from the number the
meter enforces: a count on Free, and "unlimited" only on a plan with no cap.

#### Scenario: The free card

- **WHEN** the plan catalog renders Free
- **THEN** it states three assessments, granted once
