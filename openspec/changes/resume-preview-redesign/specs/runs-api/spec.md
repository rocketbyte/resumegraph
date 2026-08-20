## MODIFIED Requirements

### Requirement: Owner-scoped access to runs

Every run operation SHALL be scoped to the authenticated owner, so a caller SHALL only read or
mutate runs owned by that caller. `GET /runs/:id` SHALL return the run status and result to its
owner and SHALL NOT return a run owned by another user. In addition, `GET /runs` SHALL return a
list of the caller's own runs as **summaries only** — `{ id, created_at, target_role?,
match_score?, status }` — ordered most recent first, and the `RunStore` SHALL expose a
`listByOwner` operation backing it. The list SHALL NOT include resume text or interview answers,
and SHALL NOT include runs owned by another user.

Both `GET /runs/:id` and `GET /runs` SHALL additionally carry the **post-tailoring match score** for
a run that has finished, as an optional field alongside the existing pre-tailoring score. The field
SHALL be absent for a run that has not produced a tailored resume, and SHALL NOT replace or overwrite
the pre-tailoring score.

The post-tailoring score SHALL be **derived when the run is read** rather than stored on the run
record, so that a run completed before this capability existed carries the score without any
migration, and so that the score can never disagree with the run data it summarizes.

`GET /runs/:id` SHALL additionally carry, for the run it returns:

- the **summary of the posting** the run was made against, for **any** run whose posting has been
  parsed — not only a run with an interview waiting — so that a client presenting a finished resume
  can say what it was tailored for;
- **when the run last changed**, so that a client holding many resumes can say which is current;
- **how many of the posting's requirements the tailored resume evidences, and how many there were**,
  for a run that has produced a tailored resume.

The coverage figures SHALL be **derived when the run is read** from the audit the run already
stored, by the same rule that derives the post-tailoring score, so that a run finished before this
existed carries them with no migration and the count can never disagree with the score. They SHALL
be absent — both of them, never one — for a run that has produced no tailored resume.

None of these additions SHALL introduce resume text or interview answers into the response: they are
a timestamp, a description of the **posting**, and two counts.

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

#### Scenario: A finished run says what it was tailored for

- **WHEN** `GET /runs/:id` returns a finished run whose posting was parsed
- **THEN** the response carries the posting's summary, as it does for a run with an interview
  waiting

#### Scenario: A finished run says when it last changed

- **WHEN** `GET /runs/:id` returns a run
- **THEN** the response carries the time that run last changed

#### Scenario: A finished run reports its requirement coverage

- **WHEN** `GET /runs/:id` returns a run that has a tailored resume
- **THEN** the response carries how many of the posting's requirements that resume evidences and
  how many requirements there were, derived from the run's stored audit

#### Scenario: A run with no tailored resume reports no coverage

- **WHEN** `GET /runs/:id` returns a run that has produced no tailored resume
- **THEN** both coverage figures are absent, rather than either being zero or appearing alone

#### Scenario: The additions carry no personal data

- **WHEN** `GET /runs/:id` returns a run with a posting, a timestamp and coverage
- **THEN** the response still contains no resume text and no interview answers
