## MODIFIED Requirements

### Requirement: Owner-scoped access to runs

Every run operation SHALL be scoped to the authenticated owner, so a caller SHALL only read or
mutate runs owned by that caller. `GET /runs/:id` SHALL return the run status and result to its
owner and SHALL NOT return a run owned by another user. In addition, `GET /runs` SHALL return a
list of the caller's own runs as **summaries only** — `{ id, created_at, target_role?,
match_score?, match_score_after?, template_id?, status }` — ordered most recent first, and the `RunStore` SHALL expose a
`listByOwner` operation backing it. The list SHALL NOT include resume text or interview answers,
and SHALL NOT include runs owned by another user.

Both `GET /runs/:id` and `GET /runs` SHALL additionally carry the **post-tailoring match score** for
a run that has finished, as an optional field alongside the existing pre-tailoring score. The field
SHALL be absent for a run that has not produced a tailored resume, and SHALL NOT replace or overwrite
the pre-tailoring score.

The post-tailoring score SHALL be **derived when the run is read** rather than stored on the run
record, so that a run completed before this capability existed carries the score without any
migration, and so that the score can never disagree with the run data it summarizes.

A summary SHALL additionally carry the **template identifier** the owner chose to present that
resume in, when one has been chosen. It is one value from the fixed template catalog and describes
how the document is presented, not the candidate, so carrying it SHALL NOT widen the personal data
a listing exposes — the listing SHALL continue to carry no resume text and no interview answers.
The field SHALL be absent for a run whose owner has never chosen a template, so that a client can
tell "not chosen" from a choice, and an older client SHALL keep parsing the response unchanged.

#### Scenario: A user cannot read another user's run

- **WHEN** `GET /runs/:id` requests a run owned by a different user
- **THEN** the API does not return that run

#### Scenario: Owner sees only their own runs in the list

- **WHEN** an authenticated user calls `GET /runs`
- **THEN** the response contains only that caller's runs, as summaries, newest first

#### Scenario: The list never leaks resume text

- **WHEN** `GET /runs` returns run summaries
- **THEN** no resume text or interview answers appear in the response

#### Scenario: A finished run reports both scores

- **WHEN** `GET /runs/:id` returns a run that has a tailored resume
- **THEN** the response carries both the pre-tailoring score and the post-tailoring score

#### Scenario: An unfinished run reports only the original score

- **WHEN** `GET /runs/:id` returns a run that has not produced a tailored resume
- **THEN** the post-tailoring score is absent and the pre-tailoring score is unchanged

#### Scenario: A run completed before the capability existed is still scored

- **WHEN** `GET /runs/:id` returns a run finished before post-tailoring scoring existed
- **THEN** the post-tailoring score is present, derived from that run's stored data

#### Scenario: Listing a finished run shows its post-tailoring score

- **WHEN** `GET /runs` includes a finished run
- **THEN** that summary carries the post-tailoring score in addition to the pre-tailoring one

#### Scenario: Reading a run stores nothing

- **WHEN** the post-tailoring score is derived to answer a read
- **THEN** the run record is not modified

#### Scenario: A listed run carries the template it is presented in

- **WHEN** `GET /runs` includes a run whose owner has chosen a template
- **THEN** that summary carries the chosen template identifier, and still carries no resume text

#### Scenario: A listed run with no chosen template omits the field

- **WHEN** `GET /runs` includes a run whose owner has never chosen a template
- **THEN** that summary omits the template identifier rather than naming a default
