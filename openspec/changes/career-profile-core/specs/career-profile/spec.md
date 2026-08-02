## ADDED Requirements

### Requirement: A candidate has one accumulated career record

The system SHALL maintain, for each account, at most one **career profile**: an owner-scoped record
of what that candidate has done, independent of any single job application.

The profile SHALL carry the candidate's career as a **résumé object of the same shape the product
already renders**, so that no second document type, renderer, or serializer is required to present
it. The profile SHALL impose no length limit on that record — length is a property of a document
sent to an employer, not of the record it is drawn from.

A candidate with no profile SHALL be a valid and expected state, distinguishable from a candidate
whose profile is empty, so that a surface can tell "nothing has been built yet" from "the record
exists and says nothing".

#### Scenario: One profile per account

- **WHEN** a career profile is requested for an account
- **THEN** at most one record is returned, scoped to that account

#### Scenario: The record is a résumé object

- **WHEN** a career profile is inspected
- **THEN** its career record validates against the same résumé schema the product renders and
  serializes, with no additional length constraint applied

#### Scenario: No profile is distinguishable from an empty one

- **WHEN** an account that has never built a profile requests it
- **THEN** the system reports that none exists, rather than returning an empty record

### Requirement: Every fact in the record is traceable to a source

The profile SHALL record the **sources** it was built from — each with a stable identifier, a kind,
a human-readable label, and when it was added — and SHALL record **provenance** linking a field in
the career record to the sources that support it.

Provenance SHALL be addressed by the same field-path vocabulary the product already uses to address
résumé fields, so a field has one address across every feature that annotates it.

Provenance SHALL be stored such that clearing an entry actually clears it, rather than being
re-merged by the persistence layer.

When the owner edits a field by hand, that field's provenance SHALL be updated to record the manual
edit, so the record never claims that a source supports text the source does not contain.

#### Scenario: A source is recorded when the record is built

- **WHEN** a career record is created or updated from a source
- **THEN** that source is listed on the profile with an identifier, a kind, a label, and a timestamp

#### Scenario: A field can be traced to what supports it

- **WHEN** a field of the career record is examined
- **THEN** the sources supporting it can be resolved from the profile's provenance

#### Scenario: Clearing provenance clears it

- **WHEN** a stored profile's provenance entry is removed and the profile is written
- **THEN** reading the profile back does not return the removed entry

#### Scenario: A hand edit does not inherit a source's claim

- **WHEN** the owner edits a field that was previously attributed to an uploaded source
- **THEN** that field's provenance records the manual edit rather than continuing to attribute the
  new text to the upload

### Requirement: Confirmed answers are preserved as evidence, verbatim

The profile SHALL carry an **evidence log**: answers the candidate has confirmed in their own words,
each stored with the question it answered, when it was captured, and the run it came from when it
came from one.

An evidence entry SHALL be stored **exactly as the candidate typed it**. The system SHALL NOT
rewrite, summarize, or paraphrase an answer on its way into the log.

An evidence entry SHALL NOT be a field of the career record. It is grounding material, on the same
footing as a source document — never résumé text presented as the candidate's own writing without
their confirmation.

#### Scenario: An answer is stored as typed

- **WHEN** a confirmed answer is added to the evidence log
- **THEN** the stored text is identical to what the candidate typed

#### Scenario: Evidence carries its question

- **WHEN** an evidence entry is read
- **THEN** it carries the question it answered and when it was captured

#### Scenario: Evidence is not résumé content

- **WHEN** the career record is rendered
- **THEN** evidence entries do not appear as résumé fields

### Requirement: The record is versioned and concurrent writes are refused, not merged

The profile SHALL carry a **monotonically increasing version**, incremented on every write.

A write SHALL declare the version it was based on. When that version is not the current one, the
write SHALL be **refused** and the caller told, rather than applied over the newer record.

The version SHALL be readable by other features, so that a document produced from the profile can
record which version of it was used.

#### Scenario: Every write advances the version

- **WHEN** the profile is written
- **THEN** the stored version is greater than the version before the write

#### Scenario: A stale write is refused

- **WHEN** a write declares a version that is no longer current
- **THEN** the write is refused, the stored record is unchanged, and the caller is told the write
  conflicted

#### Scenario: The version is available to whatever grounds on the profile

- **WHEN** the profile is read
- **THEN** its current version is part of the response

### Requirement: The profile is owner-scoped, never listed, and deletable by its owner

Reading, writing, or deleting a career profile SHALL be possible only for the account that owns it.
A request made by another account SHALL yield the same response as one for an account that has no
profile, so the endpoint discloses nothing about whether a profile exists.

There SHALL be no endpoint that lists profiles across accounts, and no response that carries another
account's profile.

The owner SHALL be able to **delete their career profile at any time, without deleting their
account**. Deletion SHALL be a hard delete of the record.

Reading, writing, or deleting the profile SHALL be **unmetered** and SHALL make **no model call** —
none of these operations generates text.

#### Scenario: Another account cannot read a profile

- **WHEN** an account requests a career profile it does not own
- **THEN** the response is the same as for an account with no profile

#### Scenario: There is no cross-account listing

- **WHEN** the career-profile API surface is inspected
- **THEN** it offers no operation that returns more than the caller's own profile

#### Scenario: The owner can delete the record alone

- **WHEN** the owner deletes their career profile
- **THEN** the record is removed and the account, its runs, and its documents remain

#### Scenario: No profile operation spends a token

- **WHEN** the career profile is read, written, or deleted
- **THEN** no model is called and no usage allowance is consumed
