# runs-api Specification

## Purpose

TBD - created by archiving change runs-api. Update Purpose after archive.

## Requirements

### Requirement: Create-run endpoint runs analyze and returns the batched form

`apps/api` SHALL expose `POST /runs` that validates a `CreateRunRequest` (resume text + job
text), runs the `analyze` segment, persists a run record keyed by `run_id`, and returns
`{ run_id, match_score, questions[], job? }` where `questions` is derived from the gap report via
`deriveQuestions`. All gap questions are returned together (the batched form).

The optional `job` field SHALL be a summary — title, company, seniority, and the de-duplicated
requirement keywords — **projected from the `JobSpec` the analyze segment already produced**. It
SHALL NOT trigger any additional model call, prompt, or output field, and the run's token cost
SHALL be identical with and without it.

#### Scenario: A run is created and returns questions

- **WHEN** `POST /runs` is called with a valid resume and job text
- **THEN** it responds with a `run_id`, the `match_score`, and the derived `questions`, and a
  run record is persisted

#### Scenario: The response carries the analyzed job summary

- **WHEN** `POST /runs` completes analysis
- **THEN** the response includes a `job` summary whose title, company, and seniority are those of
  the produced `JobSpec` and whose keywords are drawn from that spec's requirements

#### Scenario: The job summary costs no additional tokens

- **WHEN** a run is created
- **THEN** the analyze segment issues exactly the model calls it issued before, with the same
  prompts and the same output schemas

#### Scenario: Invalid request body is rejected at the boundary

- **WHEN** `POST /runs` is called with a body missing `resume_text`
- **THEN** it responds with a 4xx validation error and no run is created and no LLM call is made

### Requirement: Resume text and answers never round-trip through the client

The server SHALL hold resume text and interview answers only in the owner-scoped run record.
No response body SHALL contain the resume text, and the write step SHALL read the resume from
the stored run rather than from the client.

#### Scenario: Create response omits resume text

- **WHEN** `POST /runs` responds
- **THEN** the response body contains no resume text

#### Scenario: Answers submission does not carry the resume

- **WHEN** `POST /runs/:id/answers` is called
- **THEN** the request contains only answers (no resume text), and the server reads the resume
  from the stored run

### Requirement: Answers endpoint streams the writer output

`apps/api` SHALL expose `POST /runs/:id/answers` that validates a `SubmitAnswersRequest`, loads
the owner's run, runs the `write` segment with the answers, persists the resulting
`TailoredResume`, and streams the writer output to the client as a sequence of incremental
events followed by a terminal result event.

After the result event, the endpoint SHALL emit an **additional event carrying the run's
post-tailoring match score**, so a client watching the stream can show the finished score without a
further request. That event SHALL be additive: the incremental, result and error events SHALL keep
their existing names and payloads, and a client that does not recognize the new event SHALL be
unaffected by it.

The incremental events SHALL carry the writer's answer as it is generated. When the writer starts
another attempt, the endpoint SHALL emit a `restart` event before the new attempt's text, and the
cover-letter endpoints SHALL do the same. A client that ignores it SHALL still receive the same final
result.

The score SHALL be derived, not requested from a model, and emitting it SHALL NOT make an LLM call.

#### Scenario: Writer output is streamed then finalized

- **WHEN** `POST /runs/:id/answers` is called with valid answers
- **THEN** the client receives incremental streamed events and then a terminal event carrying
  the `TailoredResume`, and the run record is updated with the result and a `done` status

#### Scenario: Answers for an unknown or foreign run are refused

- **WHEN** `POST /runs/:id/answers` targets a `run_id` that does not belong to the caller
- **THEN** the request is refused and no LLM call is made

#### Scenario: The finished score arrives on the stream

- **WHEN** the writer completes and the result event has been sent
- **THEN** a further event carries the run's post-tailoring match score

#### Scenario: The added event costs no model call

- **WHEN** the post-tailoring score is emitted
- **THEN** it is derived from the run's own data and no additional LLM request is made

#### Scenario: An older client is unaffected

- **WHEN** a client that recognizes only the incremental, result and error events reads the stream
- **THEN** it completes the run exactly as before, ignoring the added event

#### Scenario: A failed write emits no score

- **WHEN** the writer fails and the error event is sent
- **THEN** no post-tailoring score is emitted, because there is no tailored resume to score

#### Scenario: A rejected draft is restarted

- **WHEN** the writer's first answer fails its checks and a second attempt begins
- **THEN** a `restart` event is sent before the second attempt's text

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

### Requirement: Metering gate is wired at the create-run call site

`POST /runs` SHALL call `UsageMeter.reserve` for the owner before any LLM call, proceed only on
a successful reservation, `commit` on success, and `release` when analyze fails before
completing. The reservation happens together with run creation so no run reaches an LLM call
without passing the meter.

#### Scenario: A refused reservation blocks the run

- **WHEN** the injected `UsageMeter.reserve` returns no reservation (over limit)
- **THEN** `POST /runs` responds with a quota error and makes no LLM call

#### Scenario: Failed analyze releases the reservation

- **WHEN** the analyze step throws after a reservation was made
- **THEN** the reservation is released so quota is not consumed

### Requirement: LlmPort implemented by an Anthropic adapter

`apps/api` SHALL provide an `LlmPort` adapter backed by the Anthropic SDK that returns output
validated against the caller's schema, throws a validation error on non-conforming output,
reports token usage, and forwards streamed text deltas to `onDelta` when streaming. The
Anthropic SDK SHALL appear only in this adapter — never in `libs/agents` or `libs/core`.

The validation error raised for non-conforming output SHALL carry the rejected value so the
caller's repair loop can re-prompt with it.

The adapter SHALL set an ephemeral prompt-cache breakpoint on the **system block**, so that the
system prompt and the output schema — identical for every user of a node — form one cache entry
shared across candidates. It SHALL set no other breakpoint of its own. It SHALL honor an
`LlmMessage`'s `cacheBreakpoint` flag, marking that message's content; a step declares one only where
the benchmark shows that later reads repay the extra cost of the write. The adapter SHALL NOT request an extended
cache TTL; the default ephemeral lifetime is used, because resume text is personal data that
MUST NOT be held provider-side longer than the mechanism requires.

When streaming, the adapter SHALL use the provider's streaming response and forward text as it
arrives, and SHALL validate the complete response exactly as it does without streaming. It SHALL send
the effort and reasoning setting it is given on every call.

The adapter SHALL report the provider's cache-read and cache-creation token counts in the usage
it returns.

#### Scenario: Adapter is the only place importing the LLM SDK

- **WHEN** the sources are inspected
- **THEN** the Anthropic SDK is imported only by the adapter, and `libs/agents`/`libs/core` do
  not import it

#### Scenario: The shared prefix is cached for every user

- **WHEN** the adapter issues a structured call
- **THEN** the system block carries a cache breakpoint

#### Scenario: A declared stable boundary gets its own breakpoint

- **WHEN** a message carries `cacheBreakpoint`
- **THEN** that message's content is marked in addition to the system block

#### Scenario: A different candidate reads the shared prefix

- **WHEN** two calls on the same node and model, for different candidates, are made within the
  cache lifetime
- **THEN** the second call's usage reports cache-read tokens covering the system prompt and schema

#### Scenario: Repeat call within the cache lifetime reads the prefix

- **WHEN** a repair attempt re-issues a call whose prefix is byte-identical to the previous one
- **THEN** the returned usage reports a non-zero cache-read token count

#### Scenario: Rejected output travels with the validation error

- **WHEN** the model returns a value that fails the caller's schema
- **THEN** the raised validation error carries both the schema issues and the rejected value

#### Scenario: Text is forwarded as it is generated

- **WHEN** a step streams
- **THEN** the caller receives parts of the answer before the provider has finished it

### Requirement: RunStore implemented by a Firestore adapter

`apps/api` SHALL provide a `RunStore` adapter backed by Firestore that creates, fetches, and
updates run records keyed by `run_id`, enforcing owner scoping so a fetch or update for a run
owned by another user yields nothing.

#### Scenario: Run round-trips through Firestore, not the client

- **WHEN** a run is created and later fetched by its owner
- **THEN** the full server-side state is recovered from Firestore without the client having
  resent the resume text

### Requirement: Auth and metering seams have dev defaults

The owner resolver and the `UsageMeter` SHALL be injected seams with dev defaults (a dev owner
and an allow-all meter), so the flow runs offline while their call sites stay in place for the
real implementations — `auth-accounts` (#7) and `usage-metering-billing` (#8), which land
later — to replace without changing the routes.

#### Scenario: Flow runs with dev defaults offline

- **WHEN** the API runs with the dev owner resolver and allow-all meter and an injected fake
  `LlmPort` and in-memory `RunStore`
- **THEN** a full create-run then submit-answers flow completes without auth, Stripe, a real
  key, or the emulator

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

### Requirement: A run carries the name its owner gave it

A run record SHALL carry an optional `name`: candidate-authored text titling the document. The run
listing and the single-run response SHALL both project it, and the single-run response SHALL also
carry the document's creation date, so that every surface deriving a title from that date derives
the same one. The field SHALL be optional in both, so
a run stored before the field existed, and a client that predates it, parse unchanged — and an
absent name SHALL mean the document is titled by what its origin already implies, never that the
document is untitled data.

A run's `name` SHALL NOT replace `target_role` or `job`: a renamed tailored run SHALL still report
the posting it was written against.

#### Scenario: A named run reports its name

- **WHEN** an owner lists runs or fetches one that has been named
- **THEN** the response carries that name

#### Scenario: A run stored before the field parses unchanged

- **WHEN** a run with no stored name is listed or fetched
- **THEN** the response omits the name and is otherwise unchanged

#### Scenario: The single-run response carries the creation date

- **WHEN** an owner fetches one of their runs
- **THEN** the response carries when the document was created, so a screen deriving a title from
  that date cannot disagree with the library about what the document is called

#### Scenario: A rename leaves the posting alone

- **WHEN** a run tailored to a posting is renamed
- **THEN** its target role and job summary are unchanged

### Requirement: Storing a name is owner-scoped, validated, and unmetered

An endpoint SHALL accept a new name for a single run. It SHALL reject an unauthenticated caller,
SHALL reject a caller who does not own the run, and SHALL NOT reveal whether a run it does not own
exists. The name SHALL be validated against the domain schema — trimmed, length-bounded, free of
control characters — and an invalid name SHALL be rejected without partially writing the run. An
empty name SHALL clear the stored name. The endpoint SHALL NOT consume any usage allowance and
SHALL NOT call a model. It SHALL write only the name, never a field the pipeline owns.

#### Scenario: An owner names their run

- **WHEN** the owner submits a valid name for their run
- **THEN** the name is stored and the run's other fields are unchanged

#### Scenario: A non-owner is refused

- **WHEN** a signed-in caller submits a name for a run they do not own
- **THEN** the request is refused and the response does not disclose that the run exists

#### Scenario: An over-long name is refused

- **WHEN** a caller submits a name longer than the permitted length
- **THEN** the request is refused and no part of the run is written

#### Scenario: An empty name clears the stored name

- **WHEN** the owner submits an empty name
- **THEN** the stored name is cleared and the document is titled by its derived title

#### Scenario: Naming is unmetered

- **WHEN** a run is named
- **THEN** no usage is metered and no model is called

### Requirement: A run started from a blank page is a named document

A run minted from the blank page SHALL be a document the candidate can title, on the same terms as
one tailored to a posting, without being asked for a name before the document exists. Minting SHALL
remain a single action that consumes no usage allowance.

#### Scenario: Minting stays one action

- **WHEN** a candidate starts a document from a blank page
- **THEN** the document is created and opened without a name being requested first
- **AND** no usage allowance is consumed

#### Scenario: A blank document can be named afterwards

- **WHEN** the owner names a document that was started from a blank page
- **THEN** the name is stored for it

### Requirement: Name telemetry records no name

Tracing a naming request SHALL record the run identifier and the outcome, and SHALL NOT record the
name. No span attribute, log line, or error report SHALL carry candidate-authored name text.

#### Scenario: A traced rename carries no name

- **WHEN** a naming request is traced
- **THEN** the recorded attributes carry the run id and outcome but no name text

#### Scenario: A rejected name is not echoed into telemetry

- **WHEN** a naming request is refused for an invalid name
- **THEN** the error recorded carries no part of the submitted name

### Requirement: Listing reads summaries, not documents

A run SHALL store its own summary, kept current by the run store on create and update. Listing an owner's runs SHALL read only the stored summaries. A run without one SHALL be summarized from the full record and backfilled when first listed.

#### Scenario: A listing does not read resume text

- **WHEN** an owner's runs are listed
- **THEN** the store reads only each run's `summary` field

#### Scenario: A run written before summaries existed

- **WHEN** a run with no `summary` is listed
- **THEN** it appears with the same summary as before, and its summary is written for next time

### Requirement: Runs can be listed a page at a time

`GET /runs` SHALL accept `limit` (1–100) and `cursor`. With `limit` it SHALL answer `{ items, next_cursor }`, newest first, where `next_cursor` is absent on the last page. Without `limit` it SHALL answer the full array, as before.

#### Scenario: Paging through three runs two at a time

- **WHEN** an owner with three runs requests `?limit=2`, then the returned cursor
- **THEN** the first page holds the two newest with a cursor, and the second holds the oldest with none

### Requirement: A resume written from the career record keeps the record

A run created without a supplied document SHALL be marked as written from the career record. When its resume is written, it SHALL fill the contact details and links the writer left out from the record. It SHALL also carry the record's candidate-only sections and renamed headings as editable additions in the run's first presentation. Tailored content SHALL stay as written.

#### Scenario: The phone, links and languages survive

- **WHEN** a resume is written from a record holding a phone, a link and a language, and the writer drops the phone and the link
- **THEN** the stored resume holds the phone and the link, and its presentation adds the language

#### Scenario: A supplied document is left alone

- **WHEN** a resume is written from a document the person supplied
- **THEN** nothing is carried from the record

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

### Requirement: A document can be created from an existing resume

The API SHALL expose a way to create a document for the authenticated owner from the text of a
resume they already have, producing a document whose fields are populated from that resume rather
than empty.

The created document SHALL be attributed to the caller, SHALL be finished on creation — there is no
pipeline left to run — and SHALL be reachable by every operation an existing document supports.

The request SHALL be rejected when it carries no resume text.

#### Scenario: An owner creates a document from their resume

- **WHEN** an owner submits the text of a resume
- **THEN** a document is created for them, carrying the name, contact, experience, education and
  skills that text states

#### Scenario: The new document is complete on creation

- **WHEN** a document is created from a resume
- **THEN** it is reported as finished, and opening it returns the populated resume

#### Scenario: Empty text is refused

- **WHEN** the request carries no resume text
- **THEN** it is rejected and no document is created

#### Scenario: An unauthenticated caller is refused

- **WHEN** an unauthenticated caller attempts to create a document from a resume
- **THEN** the request is refused and no document is created

### Requirement: An imported document is transcribed, never written

The structured resume SHALL be a TRANSCRIPTION of the submitted text. The import SHALL NOT rewrite,
improve, summarize or extend what the document says, and SHALL NOT add an employer, a date, a
bullet, a skill or a metric the text does not contain.

The document SHALL carry **no account of changes and no list of unevidenced requirements**: both
describe work a writer did, and no writer runs on this path.

The document SHALL be recorded as having come from a blank page rather than from a posting — it was
written for no job, so it SHALL carry no job specification, no gap report and no match score.

#### Scenario: The import reports no changes

- **WHEN** a document created from a resume is read back
- **THEN** it reports no changes made and no unevidenced requirements

#### Scenario: The import is not a tailored document

- **WHEN** a document created from a resume is read back
- **THEN** it carries no posting, no match score and no requirement coverage

### Requirement: Importing a resume is metered before the model is called

Creating a document from a resume SHALL consume one unit of the allowance that governs extracting a
document the candidate supplies — the same allowance that folding a document into the career record
consumes.

The allowance SHALL be reserved **before** any model call, and a caller whose allowance is spent
SHALL be refused without a model being called and without a document being created. When the model
call fails, the reservation SHALL be released, so a failed import does not cost the candidate.

The tailoring allowance SHALL be unaffected: exhausting imports SHALL leave the number of tailored
resumes a plan advertises untouched.

#### Scenario: An import consumes one unit of the extraction allowance

- **WHEN** an owner imports a resume successfully
- **THEN** one unit of that allowance is consumed

#### Scenario: A spent allowance refuses before spending anything

- **WHEN** an owner whose extraction allowance is spent attempts an import
- **THEN** the request is refused, no model is called, and no document is created

#### Scenario: A failed extraction costs nothing

- **WHEN** the model call fails during an import
- **THEN** the reservation is released and the allowance is unchanged

#### Scenario: Imports do not consume the tailoring allowance

- **WHEN** an owner imports a resume
- **THEN** the number of tailored resumes remaining to them is unchanged

### Requirement: Import telemetry records no resume

Tracing an import SHALL record the run identifier, the outcome and counts only. No span attribute,
log line or error report SHALL carry a name, an employer, a job title, a bullet, or any part of the
resume text.

#### Scenario: A traced import carries no resume content

- **WHEN** an import is traced
- **THEN** the recorded attributes carry the run id, the outcome and counts, and no resume content

### Requirement: A run can be created for an application

`POST /runs` SHALL accept an application id. The server SHALL read that application owner-scoped,
SHALL use the job text in the request when one is sent and the application's posting otherwise,
and SHALL refuse the request when there is neither. The run SHALL be metered in the same
transaction that creates it, exactly as a run without an application is. After the run is stored,
the server SHALL link it to the application; a failure to link SHALL be reported and SHALL NOT fail
the run.

#### Scenario: The posting comes from the application

- **WHEN** a run is created with an application id and no job text
- **THEN** the run's job text is the application's posting, an allowance is drawn as for any run,
  and the application links the run

#### Scenario: Another account's application

- **WHEN** a run is created with an application id owned by another account
- **THEN** the request is refused as not found, no run is created and no allowance is drawn

#### Scenario: A failed link does not lose the run

- **WHEN** the run is stored but linking it to the application fails
- **THEN** the run proceeds, the failure is reported, and tracking the run later links it

### Requirement: Deleting a run unlinks it from applications

Deleting a run SHALL remove the run, and every cover letter deleted with it, from every
application that links them.

#### Scenario: Deleting a tracked run

- **WHEN** the owner deletes a run that an application links
- **THEN** the application no longer links the run or its letters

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
