## ADDED Requirements

### Requirement: A document or a previous résumé can be added to the career record

The candidate SHALL be able to add a **source** to their career record: a document they upload, or a
résumé they already produced in a finished run.

Adding a source SHALL be initiated by the candidate. The system SHALL NOT fold a source into the
record without being asked.

Adding a source SHALL be **owner-scoped**: a candidate SHALL only be able to add their own uploads
and their own finished runs, and a request naming another account's run SHALL be refused in the same
way as one naming a run that does not exist.

#### Scenario: A document is added

- **WHEN** the candidate adds an uploaded résumé to their career record
- **THEN** its content becomes part of the record, subject to review

#### Scenario: A previous résumé is added

- **WHEN** the candidate adds a résumé from one of their finished runs
- **THEN** its content becomes part of the record, subject to review

#### Scenario: Nothing is added unasked

- **WHEN** a candidate uploads a résumé or finishes a run without asking for it to be added
- **THEN** the career record is unchanged

#### Scenario: Another account's run cannot be added

- **WHEN** a candidate names a run they do not own
- **THEN** the request is refused, indistinguishably from naming a run that does not exist

### Requirement: The merge cannot introduce text that no source contains

The step that decides how an incoming résumé relates to the existing record SHALL produce a **plan
expressed as decisions over identifiers** — which incoming entry corresponds to which existing
entry, and which incoming bullet duplicates which existing bullet. It SHALL NOT produce résumé text.

Every identifier in the plan SHALL be one that was present in the inputs. A plan naming an
identifier that was not SHALL be **rejected in full**, and the merge SHALL fail rather than be
partially applied.

The plan SHALL be applied by a **pure function** that copies text from the inputs. No step of the
application SHALL compose, rephrase, summarize, or otherwise generate a string.

Consequently, every string in the record after a merge SHALL be a string that was present in one of
its sources.

#### Scenario: The plan carries no prose

- **WHEN** the merge step's output is inspected
- **THEN** it contains identifiers and decisions, and no résumé text

#### Scenario: An unknown identifier fails the merge

- **WHEN** a plan names an identifier that was not in its input
- **THEN** the plan is rejected in full and the record is unchanged

#### Scenario: Merged content is traceable to a source, verbatim

- **WHEN** the record is compared to its sources after a merge
- **THEN** every string in the record appears in one of them

### Requirement: Obvious matches are settled without a model call

Entries whose employer, title and dates agree after normalization SHALL be matched **without calling
a model**, and bullets identical after normalization SHALL be deduplicated the same way.

A model SHALL be consulted only for what that leaves undecided. When nothing is left undecided, **no
model call SHALL be made**.

Adding a source that is a previous run SHALL require **no structuring call**, because that run's
résumé is already structured.

Every model call SHALL be behind a usage reservation taken **before** the call is made.

#### Scenario: An identical re-upload costs nothing

- **WHEN** a candidate adds a source whose entries and bullets all match deterministically
- **THEN** no model is called

#### Scenario: A previous run needs no structuring

- **WHEN** a candidate adds a finished run as a source
- **THEN** no structuring call is made

#### Scenario: The residue reaches the model

- **WHEN** entries remain that the deterministic rules cannot settle
- **THEN** those, and only those, are put to the model

#### Scenario: The spend is capped before it happens

- **WHEN** adding a source would call a model
- **THEN** a usage reservation is taken first, and the operation is refused when the allowance is
  exhausted

### Requirement: Disagreements between sources are reported, not decided

When two sources describe the same entry but disagree on a field, the system SHALL record a
**conflict** naming the field and both values, SHALL leave the existing value in place, and SHALL
present the disagreement to the candidate.

The system SHALL NOT resolve a conflict by preferring the more recent source, the longer value, or
any other heuristic.

The candidate's resolution SHALL be applied exactly: the value they choose is the value stored.

#### Scenario: A differing date becomes a conflict

- **WHEN** an incoming source gives a matched role a different end date
- **THEN** a conflict is reported naming the field and both values, and the stored value is unchanged
  until the candidate chooses

#### Scenario: No heuristic decides

- **WHEN** two sources disagree
- **THEN** the system does not pick a value on its own

#### Scenario: The candidate's choice is honored

- **WHEN** the candidate resolves a conflict
- **THEN** the value they chose is what the record holds

### Requirement: A merge is proposed and reviewed before it changes the record

Adding a source SHALL produce a **pending merge** that does not alter the career record, and SHALL
return a summary of what would change — what is new, what matched, and what conflicts.

The pending merge SHALL be held **server-side** and identified by a reference. The résumé content it
holds SHALL NOT be returned to the client except as the summary and the conflicts the candidate must
see to decide.

The candidate SHALL be able to **apply** or **discard** a pending merge. Applying it SHALL write the
record through the record's existing versioned write, so a merge cannot overwrite an edit made while
it was pending.

A pending merge SHALL **expire**, and expiry SHALL delete the résumé content it holds.

#### Scenario: Proposing changes nothing

- **WHEN** a source is added
- **THEN** the career record is unchanged until the merge is applied

#### Scenario: The candidate sees what would happen

- **WHEN** a merge is proposed
- **THEN** the candidate is shown what is new, what matched, and what conflicts

#### Scenario: Résumé content stays server-side

- **WHEN** the response to a proposed merge is inspected
- **THEN** it carries the summary and the conflicts, not the full résumés being merged

#### Scenario: A merge cannot clobber a concurrent edit

- **WHEN** the record is edited while a merge is pending, and the merge is then applied
- **THEN** the write is subject to the record's version check and a conflicting write is refused

#### Scenario: A forgotten merge does not persist

- **WHEN** a pending merge is neither applied nor discarded
- **THEN** it expires and the résumé content it held is deleted

### Requirement: A merged record shows every source that supports a fact

After a merge, provenance SHALL attribute a field to **every** source that supports it, not only the
one that introduced it.

The record SHALL list each source with what it was and when it was added, so a record built from
several documents can be read as such.

#### Scenario: A fact from two documents carries both

- **WHEN** a bullet present in two sources is examined after a merge
- **THEN** its provenance names both sources

#### Scenario: The record's sources are enumerable

- **WHEN** a record built from several sources is read
- **THEN** each source is listed with its kind and when it was added
