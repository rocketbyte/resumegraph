## ADDED Requirements

### Requirement: Tailoring starts from the career record

When the owner has a career record with content, the system SHALL ground a new tailoring
run on that record without asking for a file, and SHALL make no extraction call to do so.

The system SHALL still allow the owner to supply a document instead. When they do, the
tailoring SHALL be based on that document.

An owner with no record SHALL be asked for a document, as before.

#### Scenario: The record is the default source

- **WHEN** an owner with a career record starts a tailoring run without supplying a document
- **THEN** the run is grounded on the record, and no document extraction is performed

#### Scenario: A supplied document wins

- **WHEN** an owner supplies a document for a run
- **THEN** the tailoring is based on that document rather than on the record

#### Scenario: No record means no default

- **WHEN** an owner with no career record starts a run
- **THEN** the system asks for a document

### Requirement: The writer names the bullet each answer produced

The writer SHALL declare, for each bullet it derives from an interview answer, the
experience entry and the bullet within it, alongside the answers it drew on.

A declaration naming a bullet the writer's own output does not contain SHALL be rejected
and re-attempted within the existing bounded repair budget, and SHALL fail the run rather
than being persisted when that budget is exhausted.

#### Scenario: A derived bullet is addressable

- **WHEN** the writer works an answer into a bullet
- **THEN** its declaration identifies both the entry and the bullet it wrote

#### Scenario: An unresolvable declaration is refused

- **WHEN** a declaration names a bullet position the writer's output does not have
- **THEN** the output is rejected and the writer is asked again

### Requirement: An answered experience reaches the record without being asked for again

The system SHALL add, when a run finishes, the bullet the writer derived from each answer
the candidate attributed to a role the record holds — to that role, without a further
confirmation and without an additional model call.

The tailored resume SHALL be unaffected: it contains exactly what it contains today.

An answer the candidate attributed to no role, or to a role the record does not hold,
SHALL NOT be placed under any role.

#### Scenario: The bullet lands at the named role

- **WHEN** a finished run carries an answer attributed to a role the record holds
- **THEN** that role in the record gains the bullet the writer derived from that answer

#### Scenario: The tailored resume is unchanged

- **WHEN** enrichment runs
- **THEN** the resume returned for the run is identical to the one produced without it

#### Scenario: An unplaced answer enriches nothing

- **WHEN** an answer names no role, or names a role the record does not hold
- **THEN** no role in the record gains a bullet from it

#### Scenario: Enrichment costs no model call

- **WHEN** a run's answers are folded into the record and the rules settle every bullet
- **THEN** no model call is made

### Requirement: A first tailoring creates the record

The system SHALL create the career record from the resume a run generated, exactly as
generated, when that run finishes for an owner who has no record or one that says nothing —
without a further confirmation and without an additional model call.

#### Scenario: The first run brings the record into existence

- **WHEN** a run finishes for an owner with no career record
- **THEN** the record exists and holds exactly the resume that run generated

#### Scenario: A record that says nothing is filled rather than left empty

- **WHEN** a run finishes for an owner whose record has no content
- **THEN** that record is updated to hold the generated resume

#### Scenario: Creating it costs no model call

- **WHEN** the record is created from a finished run
- **THEN** no model call is made, because that resume is already structured

### Requirement: The record never gains the same experience twice

Before adding a bullet, the system SHALL compare it against the bullets already at that
role, normalized, and SHALL NOT add one the role already states.

For bullets that comparison cannot settle, the system MAY ask the merge step whether the
incoming bullet duplicates an existing one, in a single request per run, over identifiers
only, comparing against that role's bullets rather than the whole record.

Applying the same run to the record more than once SHALL replace that run's earlier
contribution rather than adding beside it.

#### Scenario: An exact restatement is dropped without asking anything

- **WHEN** a derived bullet matches a bullet already at that role after normalization
- **THEN** it is not added, and no model call is made

#### Scenario: Re-applying a run does not duplicate it

- **WHEN** the same finished run is applied to the record a second time
- **THEN** the record holds that run's bullets once, not twice

#### Scenario: The comparison is scoped to one role

- **WHEN** the merge step is asked about a derived bullet
- **THEN** it is given the bullets of the attributed role, not the whole record

### Requirement: What came from a run can be traced and removed

The record SHALL record the run a derived bullet came from, using the same source
vocabulary it already uses, so the owner can see what a run contributed and remove it.

#### Scenario: A contributed bullet names its run

- **WHEN** a bullet has been added to the record from a run
- **THEN** the record attributes it to that run

### Requirement: An uploaded resume is offered to the record, never taken

When a run was grounded on a supplied document, the system SHALL offer, after the run, to
add that document's experience to the record, and SHALL NOT add it without the owner
accepting.

Accepting SHALL go through the existing merge proposal and review — including its conflict
resolution and its own allowance — rather than a second merge path.

Declining SHALL leave the record untouched and SHALL consume no allowance.

#### Scenario: The upload is not folded in silently

- **WHEN** a run grounded on a supplied document finishes
- **THEN** the record is unchanged until the owner accepts the offer

#### Scenario: Accepting uses the reviewed merge

- **WHEN** the owner accepts
- **THEN** a merge proposal is produced for them to review before anything is written

#### Scenario: Declining costs nothing

- **WHEN** the owner declines the offer
- **THEN** no allowance is consumed and the record is unchanged

### Requirement: The owner is told what the interview added

The review step SHALL state that answered experience was added to the record, and SHALL
link to it.

#### Scenario: Enrichment is disclosed where it happens

- **WHEN** a run has enriched the record
- **THEN** the review says so and links to the record
