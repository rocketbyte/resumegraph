## ADDED Requirements

### Requirement: The interview says what the record already covered

The interview SHALL state how many of the posting's requirements the candidate's record already
evidenced, and therefore did not need to ask about — so that a shorter interview reads as the record
working rather than as something missing.

That statement SHALL be derived from what the run already holds. It SHALL NOT require a model call
and SHALL NOT introduce a separate judgement of coverage beside the one the pipeline already makes.

An interview in which nothing was covered in advance SHALL say nothing, rather than reporting zero.

#### Scenario: A shortened interview explains itself

- **WHEN** the candidate's record already evidences some of the posting's requirements
- **THEN** the interview states how many were already covered

#### Scenario: The statement costs nothing

- **WHEN** the coverage statement is produced
- **THEN** it is derived from the run's existing analysis and no model is called

#### Scenario: Nothing covered, nothing said

- **WHEN** no requirement was already evidenced
- **THEN** the interview shows no coverage statement

### Requirement: The review step discloses what was kept

After a run finishes, the review step SHALL state which answers were added to the candidate's career
record, and SHALL link to where they can be seen and removed.

The disclosure SHALL state that these entries are kept until deleted, which differs from how the run
itself is retained.

When capture is switched off, the review step SHALL show no such disclosure.

#### Scenario: The candidate is told what was captured

- **WHEN** a run finishes with confirmed answers and capture is on
- **THEN** the review step states which answers were added and links to where they can be managed

#### Scenario: The retention difference is stated

- **WHEN** the disclosure is shown
- **THEN** it states that captured answers are kept until the candidate deletes them

#### Scenario: Nothing is claimed when nothing was kept

- **WHEN** capture is switched off and a run finishes
- **THEN** no capture disclosure is shown
