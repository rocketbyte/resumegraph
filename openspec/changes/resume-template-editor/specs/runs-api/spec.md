## MODIFIED Requirements

### Requirement: A run carries the presentation chosen for it

`GET /runs/:id` SHALL carry the run's stored **presentation** — its template identifier and its
edits — as an **optional** field. A run for which no presentation has been stored SHALL omit it,
and a client that does not know the field SHALL parse the response exactly as before.

The presentation SHALL be stored on the run record itself, beside the tailored result, rather than
in a new collection — so it shares the run's owner scope, its retention, and its deletion.

Storing a presentation SHALL NOT alter the tailored result. `result.resume_object` SHALL remain
exactly what the writer produced, for every run, forever.

The run **list** (`GET /runs`) SHALL remain summary-only and SHALL NOT carry edits or any other
resume text.

#### Scenario: A run with no presentation omits the field

- **WHEN** the owner fetches a run that has never been designed
- **THEN** the response carries no presentation and is otherwise unchanged

#### Scenario: A stored presentation is returned to its owner

- **WHEN** the owner fetches a run after storing a presentation
- **THEN** the response carries that template identifier and those edits

#### Scenario: The writer's output survives editing

- **WHEN** a presentation is stored for a run
- **THEN** the run's `result.resume_object` is byte-for-byte what it was before

#### Scenario: A record written before this change still parses

- **WHEN** a run stored before presentations existed is fetched
- **THEN** it parses and returns successfully with no presentation

### Requirement: Storing a presentation is owner-scoped, validated, and unmetered

The API SHALL expose an endpoint that stores the presentation for one run.

It SHALL be **owner-scoped**: a caller who does not own the run SHALL receive the same
not-found response they receive for a run that does not exist, disclosing nothing about its
existence.

It SHALL **validate** the request against the domain's presentation schema — rejecting an unknown
template identifier, a malformed field path, and any edit set that would produce a resume the
schema refuses — and SHALL reject with a client error rather than storing partial data.

It SHALL make **no model call** and SHALL NOT consume run quota or credits. Presenting a resume the
run already produced is a data operation, not a billable one, so it SHALL NOT pass through the
metering transaction.

A subsequent store for the same run SHALL replace the previous presentation.

#### Scenario: A non-owner cannot store a presentation

- **WHEN** a caller who does not own a run stores a presentation for it
- **THEN** the response is not-found and nothing is written

#### Scenario: An unknown template is refused

- **WHEN** a presentation names a template that is not in the catalog
- **THEN** the request is rejected with a client error and nothing is written

#### Scenario: An edit that breaks the resume schema is refused

- **WHEN** a presentation's edits would produce an invalid resume object
- **THEN** the request is rejected with a client error and nothing is written

#### Scenario: Storing a presentation consumes no quota

- **WHEN** a presentation is stored
- **THEN** the caller's remaining run allowance and credit balance are unchanged, and no model
  call is made

#### Scenario: Storing twice replaces rather than accumulates

- **WHEN** a presentation is stored and then a different one is stored for the same run
- **THEN** the run carries only the second

### Requirement: Presentation telemetry records no resume text

The presentation write SHALL be observed the way every other store write is — through the
composition root's decorator, which records the collection, the operation, and a result count, and
records no argument. The route SHALL NOT import an observability SDK to add attributes of its own,
so there is no code path through which an edit value could reach a span.

#### Scenario: The route adds no instrumentation of its own

- **WHEN** the presentation route's imports are inspected
- **THEN** they include no observability SDK, and the write is traced only by the decorator applied
  in the composition root

#### Scenario: No edit value reaches a span

- **WHEN** a presentation is stored with tracing enabled
- **THEN** the recorded span attributes name the collection and the operation, and contain no path
  and no edit value
