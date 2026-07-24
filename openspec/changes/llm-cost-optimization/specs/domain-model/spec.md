## MODIFIED Requirements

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
