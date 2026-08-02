## ADDED Requirements

### Requirement: Adding a source to the career record is metered as its own operation

Adding a source to the career record SHALL consume a **source-additions** allowance, counted
separately from the tailoring-run allowance.

Adding a source SHALL NOT consume the tailoring-run allowance. A plan that advertises a number of
tailored résumés SHALL deliver that number regardless of how many sources the candidate has added.

The allowance SHALL be reserved in the **same transaction** that starts the operation, before any
model call, in the same way a tailoring run reserves its own — and SHALL be released when the
operation fails.

An operation that would exceed the allowance SHALL be refused before any model is called, and the
candidate SHALL be told which allowance was exhausted.

#### Scenario: The two allowances are independent

- **WHEN** a candidate exhausts their source-additions allowance
- **THEN** they can still start a tailoring run, up to their run allowance

#### Scenario: Tailoring is unaffected by ingestion

- **WHEN** a candidate adds several sources
- **THEN** the number of tailored résumés they may still produce is unchanged

#### Scenario: The cap precedes the spend

- **WHEN** adding a source is requested with no remaining allowance
- **THEN** it is refused before any model call, and the response names the exhausted allowance

#### Scenario: A failed operation does not consume the allowance

- **WHEN** adding a source fails after its reservation
- **THEN** the reservation is released
