## ADDED Requirements

### Requirement: Job specification schema

`libs/core` SHALL define a Zod `JobSpec` schema composed of `Requirement` items. Each
`Requirement` MUST carry a kebab-case `id`, the requirement `text` as a recruiter screens
for it, a `priority` of exactly `must_have` or `nice_to_have`, and a non-empty `keywords`
array of the exact ATS strings. `JobSpec` MUST carry `title` and MAY carry `company` and
`seniority`. The exported TypeScript type MUST be inferred from the schema.

#### Scenario: Valid job spec parses

- **WHEN** a payload with `title` and one `Requirement` (`id`, `text`, `priority: "must_have"`,
  `keywords: ["kubernetes"]`) is parsed with `JobSpec`
- **THEN** parsing succeeds and the result is typed as `JobSpec`

#### Scenario: Invalid priority is rejected

- **WHEN** a `Requirement` with `priority: "critical"` is parsed
- **THEN** parsing fails with a validation error identifying `priority`

#### Scenario: Empty keywords is rejected

- **WHEN** a `Requirement` with `keywords: []` is parsed
- **THEN** parsing fails with a validation error identifying `keywords`

### Requirement: Gap report schema

`libs/core` SHALL define a Zod `GapReport` schema containing a `match_score` integer
constrained to 0–100, a `verdict` string, and a `matches` array of `Match` items. Each
`Match` MUST reference a `requirement_id`, an `evidence` value of exactly `strong`,
`partial`, or `none`, an optional verbatim `resume_proof`, and a `question` that is
non-empty when evidence is `partial` or `none` and empty when evidence is `strong`.

#### Scenario: Score outside range is rejected

- **WHEN** a `GapReport` with `match_score: 120` is parsed
- **THEN** parsing fails with a validation error identifying `match_score`

#### Scenario: Weak evidence requires a question

- **WHEN** a `Match` with `evidence: "none"` and an empty `question` is parsed
- **THEN** parsing fails indicating a question is required for non-strong evidence

#### Scenario: Strong evidence needs no question

- **WHEN** a `Match` with `evidence: "strong"` and an empty `question` is parsed
- **THEN** parsing succeeds

### Requirement: Structured resume object schema

`libs/core` SHALL define a Zod `ResumeObject` schema — NOT a text blob — with fields:
`name`, `contact` (email, optional phone, optional location), `links[]`, optional
`headline`, `summary`, `skills`, `experience[]`, `education[]`, and `certifications[]`.
Each `experience` entry MUST include `company`, `title`, `start`, `end`, `bullets[]`, and
`tech[]`, where `start`/`end` are display strings (e.g. `"2021-03"`, `"Present"`). The
schema MUST be renderable by a template without re-parsing free text.

#### Scenario: Minimal valid resume object parses

- **WHEN** a `ResumeObject` with `name`, `contact.email`, and one `experience` entry
  (`company`, `title`, `start`, `end`, one `bullet`) is parsed
- **THEN** parsing succeeds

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
standards, so every agent injects identical guidance from one place.

#### Scenario: Guide is a single exported source

- **WHEN** any consumer imports `GUIDE` from `@cvgs/core`
- **THEN** it receives the same constant text and there is no second copy in the codebase

### Requirement: LLM-facing schemas stay within JSON-Schema support

The LLM-facing schemas (`JobSpec`, `GapReport`, `ResumeObject`, `TailoredResume`) SHALL
avoid Zod constructs that do not convert to standard JSON Schema (e.g. `.transform`,
wire-level `.brand`, recursive lazy refs), so they can be handed to the `LlmPort` as
structured-output targets.

#### Scenario: Every LLM-facing schema converts to JSON Schema

- **WHEN** the test suite converts each LLM-facing schema to JSON Schema
- **THEN** conversion succeeds for all of them without throwing

### Requirement: Personal-data fields are marked

The system SHALL make the schemas carrying personal data — `ResumeObject`, raw resume/job
text, and interview answers — identifiable as personal data through a documented in-code
convention, so retention and deletion logic can target them mechanically.

#### Scenario: PII surface is discoverable

- **WHEN** a developer inspects the resume/answer types
- **THEN** the personal-data marker/convention identifies them as subject to retention and
  deletion rules
