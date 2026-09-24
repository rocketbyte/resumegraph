## MODIFIED Requirements

### Requirement: Job specification schema

`libs/core` SHALL define a Zod `JobSpec` schema with a `title`, a defaulted `company` and
`seniority`, a `requirements` array, and a defaulted `role_profile`. Each `Requirement` MUST carry
a kebab-case `id`, the requirement `text` as a recruiter screens for it, a `priority` of exactly
`must_have` or `nice_to_have`, and a non-empty `keywords` array of exact ATS strings. The
`role_profile` SHALL carry the role's `field` and a list of `success_measures`, both defaulting
empty, so a job spec stored before it existed parses unchanged.

Constraints that the provider does not enforce when handed as JSON Schema — notably the
kebab-case `id` pattern and the number of success measures — SHALL additionally be stated as
field descriptions, so a non-conforming value is prevented rather than caught after generation.

#### Scenario: Non-kebab id is rejected

- **WHEN** a `Requirement` with `id: "Terraform_IAC"` is parsed
- **THEN** parsing fails with a validation error identifying `id`

#### Scenario: Identifier format reaches the model

- **WHEN** `JobSpecSchema` is converted to JSON Schema
- **THEN** the `id` field carries a description stating the kebab-case format with an example

#### Scenario: A stored job spec without a role profile parses

- **WHEN** a job spec without `role_profile` is parsed
- **THEN** it parses with an empty field and no success measures

### Requirement: Shared ATS guide constant

`libs/core` SHALL export a single `GUIDE` string constant holding the full 2026 recruiter/ATS
standards, and SHALL render every per-node slice from the same knowledge base with `buildGuide`,
so no agent carries guidance from a second source. `GUIDE` SHALL be produced by rendering the
`resume-knowledge-base` rather than authored independently.

#### Scenario: Guide is a single exported source

- **WHEN** any consumer imports `GUIDE` from `@cvgs/core`
- **THEN** it receives the same constant text and there is no second copy in the codebase

#### Scenario: Guide reflects the knowledge base

- **WHEN** `GUIDE` or a slice is evaluated
- **THEN** it is the digest rendered from the canonical resume knowledge base, not a
  hand-maintained duplicate of the rules
