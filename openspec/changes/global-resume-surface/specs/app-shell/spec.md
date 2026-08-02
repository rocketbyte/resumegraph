## ADDED Requirements

### Requirement: Navigation leads with the career record

Primary navigation SHALL include a **Global resume** entry in the workspace group, ordered **before**
the tailored-documents entry.

Exactly one navigation entry SHALL be marked current for any address, as the shell already requires:
the Global resume section SHALL own its own addresses and SHALL NOT be marked current while a
tailored document is open, nor the reverse.

#### Scenario: The entry is present and ordered first

- **WHEN** the sidebar is rendered for a signed-in candidate
- **THEN** the workspace group lists Global resume before Documents

#### Scenario: Exactly one entry is current

- **WHEN** the candidate is on the Global resume screen
- **THEN** that entry is marked current and the Documents entry is not

#### Scenario: Opening a tailored document does not light the record

- **WHEN** the candidate opens a tailored document
- **THEN** the Documents entry is marked current and Global resume is not
