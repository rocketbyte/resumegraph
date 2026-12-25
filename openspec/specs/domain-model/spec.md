# domain-model Specification

## Purpose

TBD - created by archiving change domain-core. Update Purpose after archive.

## Requirements

### Requirement: Job specification schema

`libs/core` SHALL define a Zod `JobSpec` schema with a `title`, a defaulted `company` and
`seniority`, and a `requirements` array. Each `Requirement` MUST carry a kebab-case `id`,
the requirement `text` as a recruiter screens for it, a `priority` of exactly `must_have` or
`nice_to_have`, and a non-empty `keywords` array of exact ATS strings.

Constraints that the provider does not enforce when handed as JSON Schema — notably the
kebab-case `id` pattern — SHALL additionally be stated as field descriptions, so a
non-conforming value is prevented rather than caught after generation.

#### Scenario: Non-kebab id is rejected

- **WHEN** a `Requirement` with `id: "Terraform_IAC"` is parsed
- **THEN** parsing fails with a validation error identifying `id`

#### Scenario: Identifier format reaches the model

- **WHEN** `JobSpecSchema` is converted to JSON Schema
- **THEN** the `id` field carries a description stating the kebab-case format with an example

### Requirement: Gap report schema

`libs/core` SHALL define a Zod `GapReport` schema containing a `match_score` integer
constrained to 0–100, a `verdict` string, and a `matches` array of `Match` items. Each
`Match` MUST reference a `requirement_id`, an `evidence` value of exactly `strong`,
`partial`, or `none`, an optional verbatim `resume_proof`, and a `question` that is
non-empty when evidence is `partial` or `none` and empty when evidence is `strong`.

The conditional `question` rule cannot be expressed in JSON Schema and is erased when the
schema is converted for structured output. The schema SHALL therefore ALSO state that rule —
and the intent of `match_score`, `resume_proof`, and `question` — as field descriptions that
survive JSON-Schema conversion, so the model is instructed in the rule rather than only
judged against it.

#### Scenario: Score outside range is rejected

- **WHEN** a `GapReport` with `match_score: 120` is parsed
- **THEN** parsing fails with a validation error identifying `match_score`

#### Scenario: Weak evidence requires a question

- **WHEN** a `Match` with `evidence: "none"` and an empty `question` is parsed
- **THEN** parsing fails indicating a question is required for non-strong evidence

#### Scenario: Strong evidence needs no question

- **WHEN** a `Match` with `evidence: "strong"` and an empty `question` is parsed
- **THEN** parsing succeeds

#### Scenario: The conditional question rule reaches the model

- **WHEN** `GapReportSchema` is converted to JSON Schema
- **THEN** the `question` field carries a description stating that it is required when
  evidence is `partial` or `none` and empty when evidence is `strong`

### Requirement: Structured resume object schema

`libs/core` SHALL define a Zod `ResumeObject` schema — NOT a text blob — with fields:
`name`, `contact` (**optional** email, optional phone, optional location), `links[]`,
optional `headline`, `summary`, `skills`, `experience[]`, `education[]`, and
`certifications[]`. Each `experience` entry MUST include `company`, `title`, `start`, `end`,
`bullets[]`, and `tech[]`, where `start`/`end` are display strings (e.g. `"2021-03"`,
`"Present"`). The schema MUST be renderable by a template without re-parsing free text.

No contact field may be mandatory. A resume whose email did not survive text extraction has
no honest completion, and a required field in that position forces the writer to either
fabricate a value — violating the never-invent constraint — or fail validation repeatedly at
full model cost. Absent contact details SHALL parse successfully and be handled by the
renderer.

#### Scenario: Minimal valid resume object parses

- **WHEN** a `ResumeObject` with `name`, `contact.email`, and one `experience` entry
  (`company`, `title`, `start`, `end`, one `bullet`) is parsed
- **THEN** parsing succeeds

#### Scenario: Missing email parses rather than forcing fabrication

- **WHEN** a `ResumeObject` whose `contact` carries no `email` is parsed
- **THEN** parsing succeeds and `contact.email` is undefined

#### Scenario: Experience without a company is rejected

- **WHEN** an `experience` entry omits `company`
- **THEN** parsing fails with a validation error identifying `company`

### Requirement: Tailored resume result schema

`libs/core` SHALL define a Zod `TailoredResume` schema of exactly
`{ resume_object: ResumeObject, changes: string[], still_missing: string[] }`. Content that
cannot be honestly grounded MUST be representable in `still_missing` rather than forced into
`resume_object`.

#### Scenario: Result carries the structured object and audit trail

- **WHEN** a `TailoredResume` with a valid `resume_object`, a non-empty `changes`, and a
  `still_missing` list is parsed
- **THEN** parsing succeeds and `resume_object` is a `ResumeObject`

### Requirement: Shared ATS guide constant

`libs/core` SHALL export a single `GUIDE` string constant holding the 2026 recruiter/ATS
standards, so every agent injects identical guidance from one place. `GUIDE` SHALL be produced
by rendering the `resume-knowledge-base` (`buildGuide` over the canonical knowledge base) rather
than authored independently, so the injected guidance and the structured rules share one content
authority and cannot diverge.

#### Scenario: Guide is a single exported source

- **WHEN** any consumer imports `GUIDE` from `@resumegraph/core`
- **THEN** it receives the same constant text and there is no second copy in the codebase

#### Scenario: Guide reflects the knowledge base

- **WHEN** `GUIDE` is evaluated
- **THEN** it is the digest rendered from the canonical resume knowledge base, not a
  hand-maintained duplicate of the rules

### Requirement: LLM-facing schemas stay within JSON-Schema support

The schemas handed to the `LlmPort` as structured-output targets SHALL convert to standard
JSON Schema without error. Any semantic constraint that does NOT survive that conversion —
cross-field refinements in particular — SHALL be restated as a field description on the
field it governs, so that conversion loses no instruction the model needs.

#### Scenario: Every LLM-facing schema converts

- **WHEN** `JobSpec`, `GapReport`, `ResumeObject`, and `TailoredResume` are converted to
  JSON Schema
- **THEN** conversion succeeds for each and yields an object schema

#### Scenario: No LLM-facing field is silently unexplained

- **WHEN** an LLM-facing schema carries a cross-field refinement or a pattern constraint
- **THEN** the converted JSON Schema carries a description on the governed field conveying
  that constraint in prose

### Requirement: Personal-data fields are marked

The system SHALL make the schemas carrying personal data — `ResumeObject`, raw resume/job
text, and interview answers — identifiable as personal data through a documented in-code
convention, so retention and deletion logic can target them mechanically.

#### Scenario: PII surface is discoverable

- **WHEN** a developer inspects the resume/answer types
- **THEN** the personal-data marker/convention identifies them as subject to retention and
  deletion rules

### Requirement: Post-tailoring match score is derived, not asked of a model

`libs/core` SHALL define a framework-free, pure derivation of a **post-tailoring match score** for a
completed run, computed from data the run already holds: the job specification's requirements and
their priority, the gap report's per-requirement evidence, the candidate's answers, and the writer's
`still_missing` list.

The derivation SHALL NOT make a model call, SHALL NOT read resume text or the content of any answer,
and SHALL yield a single integer in `[0, 100]`.

A requirement SHALL count as **closed** when all of the following hold: the gap report scored its
evidence as `partial` or `none`; the candidate supplied a non-empty answer for it; and the writer did
not report it as still missing. A requirement the writer reported as still missing SHALL NOT count as
closed regardless of whether it was answered.

Requirements SHALL be weighted by their priority, and a `must_have` SHALL carry strictly more weight
than a `nice_to_have`, because a requirement that gets a resume rejected when absent is not worth the
same as one that does not.

The derived score SHALL NOT be lower than the run's pre-tailoring score, and SHALL NOT exceed 100.
The gain over the pre-tailoring score SHALL be bounded by the headroom that score left, so that
closing every weak requirement yields 100 and closing none yields exactly the pre-tailoring score.

The pre-tailoring score in the gap report SHALL remain the model's own judgement of the original
resume and SHALL NOT be re-derived, so that the two numbers a reader compares share an origin.

#### Scenario: Closing weak requirements raises the score

- **WHEN** a completed run's weak requirements were answered and none were reported still missing
- **THEN** the derived score is higher than the run's pre-tailoring score

#### Scenario: Closing every weak requirement reaches full match

- **WHEN** every weak requirement in a run is closed
- **THEN** the derived score is 100

#### Scenario: An unanswered gap earns nothing

- **WHEN** no weak requirement received an answer
- **THEN** the derived score equals the pre-tailoring score

#### Scenario: A requirement the writer could not ground earns nothing

- **WHEN** a weak requirement was answered but the writer reported it as still missing
- **THEN** it does not count as closed and contributes nothing to the score

#### Scenario: Must-haves move the score more than nice-to-haves

- **WHEN** two otherwise identical runs close one requirement each, one a `must_have` and one a
  `nice_to_have`
- **THEN** the run that closed the `must_have` has the higher derived score

#### Scenario: The score never regresses

- **WHEN** the derivation runs for any completed run
- **THEN** the result is greater than or equal to that run's pre-tailoring score and at most 100

#### Scenario: A run with no weak requirements is unchanged

- **WHEN** the gap report scored every requirement as `strong`
- **THEN** the derived score equals the pre-tailoring score and no division by zero occurs

#### Scenario: The derivation reads no personal data

- **WHEN** the score is derived
- **THEN** it uses requirement identifiers, priorities, evidence values, whether an answer is
  non-empty, and the writer's still-missing entries, and reads no resume text or answer content

#### Scenario: The pre-tailoring score is untouched

- **WHEN** a post-tailoring score is derived for a run
- **THEN** the run's gap report score is unchanged and still reflects the original resume

### Requirement: A resume's dates have a defined chronological order

The domain SHALL provide a pure function that reads a resume and reports where its dates disagree
with the chronological rules the knowledge base already states. It SHALL call no model, perform no
I/O, and return the same answer for the same resume.

It SHALL report a range whose end precedes its start, and entries that are out of
reverse-chronological order within their own section.

Order SHALL be judged by the sequence the entries are DRAWN in, never by the order their paths are
numbered in. A resume the candidate has reordered keeps each entry's original path so that a stored
edit follows the role rather than the position — so the path index records where an entry began,
while this requirement is about where it sits now.

Each report SHALL identify the field by the same PATH the document addresses it by, so a caller can
find the field without knowing the resume's shape.

#### Scenario: A range that ends before it starts is reported

- **WHEN** an entry starts later than it ends
- **THEN** that entry is reported, identifying the field

#### Scenario: Entries out of reverse-chronological order are reported

- **WHEN** an entry starts more recently than the entry above it
- **THEN** the later entry is reported as out of order

#### Scenario: A reordered resume is judged as it is drawn

- **WHEN** entries have been reordered so that their drawn order differs from their path order
- **THEN** they are judged by the drawn order, and an entry whose path index is out of sequence but
  whose position is correct is not reported

#### Scenario: A correctly ordered resume reports nothing

- **WHEN** every section runs most recent first and no range is inverted
- **THEN** nothing is reported

#### Scenario: Experience and education are both checked

- **WHEN** either section is out of order
- **THEN** it is reported, by the same rule

### Requirement: An incomplete or free-form date is not an error

The function SHALL NOT report a date the candidate has not finished typing, nor one written in a
form the comparison cannot read. Only a date it can read and compare SHALL be judged.

A current role SHALL be treated as the most recent point in time, so a role that is current is
never reported as ending before it started, nor as being out of order with a role that ended.

Reporting SHALL be per SECTION: a section whose dates cannot be read SHALL NOT suppress the check
on a section whose dates can.

#### Scenario: An empty date is not an error

- **WHEN** an entry carries no start or no end
- **THEN** nothing is reported for it

#### Scenario: A date in a form the comparison cannot read is left alone

- **WHEN** a date is written in a form the function cannot parse
- **THEN** it is not reported, rather than reported as wrong

#### Scenario: A current role is the most recent point in time

- **WHEN** an entry's end marks it as current
- **THEN** it is not reported as ending before it starts, and a role that ended earlier may sit
  below it without being reported

#### Scenario: A year alone is comparable

- **WHEN** a date carries a year without a month
- **THEN** it is compared by that year rather than ignored
