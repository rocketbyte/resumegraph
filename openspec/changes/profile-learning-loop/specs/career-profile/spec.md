## ADDED Requirements

### Requirement: Confirmed answers from a finished run are kept as evidence

When a tailoring run finishes, the answers the candidate confirmed during it SHALL be added to their
career record's evidence log, each carrying the question it answered, when it was captured, and the
run it came from.

An answer SHALL be stored **exactly as the candidate typed it**. Nothing SHALL rewrite, summarize,
or normalize it on the way in.

**Only text the candidate personally typed and submitted** SHALL be captured. Model-written content
— including the tailored resume the run produced — SHALL NOT enter the record by this path.

Answers from a run that did not finish SHALL NOT be captured.

Capturing SHALL NOT be able to fail a run: when the record cannot be updated, the run SHALL still
succeed and the failure SHALL be recorded for operators rather than shown as a failed run.

#### Scenario: A finished run's answers are kept

- **WHEN** a tailoring run finishes with confirmed answers
- **THEN** each becomes an evidence entry carrying its question, its date, and its run

#### Scenario: Nothing is reworded on capture

- **WHEN** a captured answer is read back
- **THEN** it is identical to what the candidate typed

#### Scenario: Generated content does not enter the record

- **WHEN** a run finishes
- **THEN** the resume it produced is not added to the career record

#### Scenario: An abandoned run leaves nothing behind

- **WHEN** a run is started and never finished
- **THEN** nothing from it is added to the career record

#### Scenario: A capture failure does not break the run

- **WHEN** the record cannot be updated after a run finishes
- **THEN** the run still succeeds and the candidate receives their resume

### Requirement: Captured evidence is visible, attributable, and removable

The candidate SHALL be able to see every evidence entry the product holds for them, each with the
question it answered, when it was captured, and the run it came from.

The candidate SHALL be able to **delete any individual entry**. Deletion SHALL go through the
record's existing versioned write, so it is subject to the same conflict handling as any other change
to the record.

An entry SHALL NOT be editable. The log is a record of what the candidate said, and revising it would
make it a record of what they would prefer to have said.

#### Scenario: Everything held is listed

- **WHEN** the candidate views their career record
- **THEN** every evidence entry is listed with its question, its date, and its run

#### Scenario: An entry can be removed

- **WHEN** the candidate deletes an evidence entry
- **THEN** it is removed from the record and is no longer used to ground any future run

#### Scenario: An entry cannot be reworded

- **WHEN** the evidence list is inspected
- **THEN** it offers deletion and offers no way to edit an entry's text

### Requirement: The candidate can stop evidence being captured

The candidate SHALL be able to turn off the capture of confirmed answers.

While it is off, finishing a run SHALL add nothing to the record, and the interview SHALL behave
exactly as it does for a candidate whose record holds no evidence.

Turning it off SHALL NOT delete what was already captured, and the control SHALL say so, so that
"stop" is never mistaken for "erase".

#### Scenario: Capture can be switched off

- **WHEN** the candidate turns capture off and then finishes a run
- **THEN** nothing is added to their career record

#### Scenario: Stopping is not erasing

- **WHEN** the candidate turns capture off
- **THEN** previously captured evidence remains, and the control states this

### Requirement: Evidence is retained on the record's terms, and this is disclosed

An evidence entry SHALL be retained for as long as the career record is, which is until the
candidate deletes it — **not** for the lifetime of the run that collected it.

This difference SHALL be stated to the candidate at the point of capture and on the screen where the
record is managed.

#### Scenario: The retention change is disclosed at capture

- **WHEN** answers are captured after a run
- **THEN** the candidate is told what was kept and that it is kept until they delete it

#### Scenario: The retention is restated where it is managed

- **WHEN** the candidate views their evidence
- **THEN** the screen states that these entries are kept until deleted
