## ADDED Requirements

### Requirement: A finished resume is replaced only by a finished rewrite

While a run that has a tailored resume is rewritten, from follow-up answers or from a retry, its status, resume, presentation and answers SHALL stay as they were. When the writer succeeds, the new resume, the presentation moved onto it and the merged answers SHALL be stored together, based on the presentation and answers the run holds at that moment.

#### Scenario: The resume can be used while it is rewritten

- **WHEN** the owner opens the run during a follow-up rewrite
- **THEN** it is `done` and carries the previous resume

#### Scenario: An edit saved during the rewrite is kept

- **WHEN** a presentation is stored for the run after the rewrite began and before it finished
- **THEN** the finished run carries that presentation's edits

#### Scenario: A finished resume marked failed before this change

- **WHEN** the owner retries a `failed` run that has a tailored resume and the writer succeeds
- **THEN** the run is `done` with the new resume and the candidate's edits on the entries they were made on

### Requirement: A failed rewrite leaves a finished resume as it was

When rewriting a finished resume fails or is interrupted, the run SHALL be unchanged and the requirements it asked about SHALL still be offered. The failure SHALL still be reported and recorded. A run with no tailored resume SHALL still be marked `failed` when its write fails.

#### Scenario: A follow-up fails

- **WHEN** the writer fails while rewriting a finished resume from a follow-up answer
- **THEN** the run is still `done` with the same resume, edits and answers, the client receives the error event, and the same question is still returned

#### Scenario: A first write that fails is unchanged

- **WHEN** the writer fails on a run that has no tailored resume
- **THEN** the run is `failed` and can be retried with the answers it holds
