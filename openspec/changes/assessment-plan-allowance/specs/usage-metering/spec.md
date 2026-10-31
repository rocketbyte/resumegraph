# usage-metering — Delta

## ADDED Requirements

### Requirement: Assessments draw their own allowance

The system SHALL meter a graded skills assessment as the `assessment` operation, separate from every
other allowance. Free SHALL hold a one-time grant of three, kept across months and plan changes. Pro
and Starter SHALL be unlimited. Purchased credits SHALL NOT pay for an assessment.

#### Scenario: The grant is spent

- **WHEN** a free account has three graded assessments and holds purchased credits
- **THEN** a fourth is refused and the credit balance is unchanged

#### Scenario: A paid account

- **WHEN** a Pro account grades its hundredth assessment this month
- **THEN** it is scored

### Requirement: An assessment reservation is refunded and never drawn twice

The system SHALL release the reservation when grading fails. Resending an attempt that was already
graded SHALL NOT draw a second unit.

#### Scenario: Grading fails

- **WHEN** the assessment service fails while grading
- **THEN** the unit is refunded and the attempt can be resent

#### Scenario: An attempt is resent

- **WHEN** the same `attempt_id` is graded twice
- **THEN** one unit is drawn

### Requirement: The usage view reports the assessment allowance

The usage view SHALL report the limit, the used count and what remains. An unlimited plan SHALL
report a `null` limit and no remaining figure.

#### Scenario: Unlimited

- **WHEN** a Pro account reads its usage
- **THEN** the assessment limit is `null` and no remaining figure is present
