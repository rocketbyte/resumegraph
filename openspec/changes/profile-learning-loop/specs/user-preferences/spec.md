## ADDED Requirements

### Requirement: Capturing answers into the career record is a setting

Settings SHALL offer one control governing whether confirmed answers are added to the career record
when a run finishes.

The control SHALL state what it does in plain language: that answers the candidate gives during an
interview are kept on their career record so future interviews do not ask the same questions, and
that they are kept until deleted.

The control SHALL state that turning it off does not delete what was already captured, and SHALL
point at where existing evidence can be seen and removed.

The setting SHALL default to on, and its default SHALL be the same for existing and new accounts.

#### Scenario: The control exists and explains itself

- **WHEN** the candidate opens settings
- **THEN** one control governs answer capture and states what it does and how long entries are kept

#### Scenario: Turning it off is distinguished from deleting

- **WHEN** the candidate reads the control
- **THEN** it states that turning it off leaves existing evidence in place, and points at where to
  remove it

#### Scenario: The setting takes effect

- **WHEN** the candidate turns the setting off and finishes a run
- **THEN** nothing is added to their career record
