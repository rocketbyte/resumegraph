# runs-api — Delta

## ADDED Requirements

### Requirement: A run's posting is readable by its owner

The API SHALL expose a read that returns, for a single run, **the job posting that run was tailored
against** — the text as it was submitted — together with the requirements the pipeline extracted
from it. The read SHALL be scoped to the authenticated owner: a caller who does not own the run
SHALL be refused, and the refusal SHALL NOT disclose whether the run exists.

The read SHALL be **separate from the single-run response**, so that fetching a run to display,
edit, or interview does not carry the posting. A run that has no posting — one started from a blank
page — SHALL have no posting to return, and the read SHALL say so rather than returning an empty
posting.

The response SHALL contain **no resume text and no interview answers**.

#### Scenario: An owner reads the posting their resume was tailored against

- **WHEN** the owner requests the posting for one of their tailored runs
- **THEN** the response carries the posting text as it was submitted, and the requirements
  extracted from it

#### Scenario: A non-owner is refused without disclosure

- **WHEN** a signed-in caller requests the posting for a run they do not own
- **THEN** the request is refused, and the response does not reveal that the run exists

#### Scenario: An unauthenticated caller is refused

- **WHEN** an unauthenticated caller requests a run's posting
- **THEN** the request is refused

#### Scenario: A document started from a blank page has no posting

- **WHEN** the owner requests the posting for a run started from a blank page
- **THEN** the response reports that there is no posting, rather than an empty one

#### Scenario: The single-run response is unchanged

- **WHEN** a run is fetched for display
- **THEN** the response does not carry the posting text, and is otherwise as it was

#### Scenario: The posting read carries no personal data of the candidate

- **WHEN** a run's posting is returned
- **THEN** the response contains no resume text and no interview answers

### Requirement: Each requirement reports whether the tailored resume evidences it

The posting read SHALL report, for **each requirement** the pipeline extracted, whether the
tailored resume evidences it or it remains a gap, alongside the requirement's priority and the
keyword strings the pipeline recorded for it.

That outcome SHALL be **derived when the run is read**, by the **same rule** that produces the
requirement coverage count already reported for the run, so that the per-requirement outcomes and
the count can never disagree. It SHALL be derived from data the run already stored, so a run
finished before this existed reports its outcomes with no migration, and it SHALL NOT cause a model
call and SHALL NOT consume any usage allowance.

For a run that has **not produced a tailored resume**, only a requirement the original resume
already evidenced SHALL be reported as evidenced; every other requirement SHALL be reported as a
gap, rather than being credited on the strength of an answered question alone.

An outcome SHALL be an enumerated value derived from whether an answer was given, never from what
an answer said.

#### Scenario: A finished run reports an outcome per requirement

- **WHEN** the owner reads the posting for a run that produced a tailored resume
- **THEN** each extracted requirement carries whether that resume evidences it or it remains a gap

#### Scenario: The outcomes agree with the coverage count

- **WHEN** a run reports both its requirement coverage and its per-requirement outcomes
- **THEN** the number of requirements reported as evidenced equals the coverage count reported for
  that run

#### Scenario: A run finished before this existed reports outcomes

- **WHEN** the owner reads the posting for a run finished before per-requirement outcomes existed
- **THEN** the outcomes are present, derived from that run's stored audit

#### Scenario: An unfinished run credits only what the original resume proved

- **WHEN** the owner reads the posting for a run that has produced no tailored resume
- **THEN** only the requirements the original resume already evidenced are reported as evidenced,
  and every other requirement is reported as a gap

#### Scenario: Reading the posting is unmetered and calls no model

- **WHEN** a run's posting is read
- **THEN** no usage is metered and no model is called

### Requirement: Posting telemetry records no posting

Tracing a posting read SHALL record the run identifier and the outcome of the request, and SHALL
NOT record the posting text, a requirement's text, or a keyword. No span attribute, log line, or
error report SHALL carry any part of the posting.

#### Scenario: A traced posting read carries no posting text

- **WHEN** a posting read is traced
- **THEN** the recorded attributes carry the run id and the outcome, and no part of the posting
