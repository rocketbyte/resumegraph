# resume-knowledge-base Specification

## Purpose

TBD - created by archiving change resume-knowledge-base. Update Purpose after archive.

## Requirements

### Requirement: Documented, versioned knowledge base in libs/core

`libs/core` SHALL define a framework-free (zod-only) `KnowledgeBase` value holding the 2026
resume/recruiter/ATS standards as structured data: a `version` string and an ordered `rules`
array. Each `Rule` MUST carry a stable kebab-case `id`, a `dimension`, a `statement` a writer
can act on, and a `rationale` explaining why a recruiter or ATS expects it. The exported
TypeScript types MUST be inferred from Zod schemas. The knowledge base MUST NOT perform I/O,
network access, or contain personal data.

#### Scenario: Knowledge base parses as structured data

- **WHEN** the canonical knowledge base is validated against its `KnowledgeBase` schema
- **THEN** validation succeeds and it exposes a `version` and a non-empty `rules` array

#### Scenario: Every rule is documented and addressable

- **WHEN** the rules are inspected
- **THEN** each rule has a unique `id`, a `dimension`, a non-empty `statement`, and a non-empty
  `rationale`

### Requirement: The seven content dimensions are covered

The knowledge base SHALL classify every rule under exactly one of seven fixed dimensions —
`content-sections`, `format-ats`, `dates-tense-voice`, `length-language`, `skills-keywords`,
`impact-quantification`, `recruiter-attractiveness` — and SHALL contain at least one rule in
each dimension. A rule's `dimension` MUST be one of these values.

#### Scenario: All dimensions are represented

- **WHEN** the rules are grouped by `dimension`
- **THEN** all seven dimensions are present and each has at least one rule

#### Scenario: Unknown dimension is rejected

- **WHEN** a rule with a `dimension` outside the seven fixed values is validated
- **THEN** validation fails identifying `dimension`

### Requirement: Keyword and grounding rules are encoded

The knowledge base SHALL encode the product's core writing constraints as explicit rules:
under `skills-keywords`, that the posting's exact ATS keyword surface forms are used verbatim
alongside a natural expansion and never keyword-stuffed; and, consistent with the never-invent
constraint, that skills and claims MUST be grounded in real experience rather than fabricated.

#### Scenario: Exact-keyword rule is present

- **WHEN** the `skills-keywords` rules are read
- **THEN** a rule requires the posting's exact ATS keyword forms to appear verbatim with a
  natural expansion, and a rule forbids keyword stuffing

#### Scenario: Grounding rule is present

- **WHEN** the knowledge base is read
- **THEN** a rule requires skills and claims to be grounded in real experience, not invented

### Requirement: Dates, tense, and format rules match the resume object

The knowledge base SHALL state the temporal and formatting conventions that the `ResumeObject`
schema renders: reverse-chronological ordering, `YYYY-MM`/`Present` date display, past tense
for past roles and present tense for the current role, single-column ATS-safe layout with no
tables or graphics, and no first-person pronouns.

#### Scenario: Temporal and format rules are stated

- **WHEN** the `dates-tense-voice` and `format-ats` rules are read
- **THEN** they include reverse-chronological ordering, the `YYYY-MM`/`Present` date form,
  tense-by-role, single-column ATS-safe layout, and no-first-person-pronoun guidance

### Requirement: GUIDE is derived from the knowledge base

`libs/core` SHALL expose a pure `buildGuide(knowledgeBase)` function that renders the injected
prompt digest from the structured rules, and the exported `GUIDE` constant SHALL be the result
of applying it to the canonical knowledge base — never authored independently. Every rule's
guidance MUST be represented in the digest so the prompt and the structured data cannot diverge.

#### Scenario: GUIDE is generated, not duplicated

- **WHEN** `GUIDE` is produced
- **THEN** it equals `buildGuide` applied to the canonical knowledge base, with no separately
  maintained copy of the rules

#### Scenario: Digest covers every rule

- **WHEN** `buildGuide` renders the digest for the canonical knowledge base
- **THEN** every rule `id` in the base is represented in the rendered digest

### Requirement: Structured rules are consumable by UI and tests

The knowledge base SHALL be importable as structured data so consumers other than the agents —
the web tailoring flow and the test suite — can read rules by `dimension` without parsing the
prompt digest string.

#### Scenario: Consumer reads rules by dimension

- **WHEN** a consumer requests the rules for a given `dimension`
- **THEN** it receives the typed `Rule[]` for that dimension without inspecting the `GUIDE` string

### Requirement: Rules follow recruiting practice

The knowledge base SHALL encode that a resume states what the candidate did and never what they lack, that the summary does not copy the bullets, that each skill is listed once and a certification only under certifications, and that a move to another field is named in the headline after the candidate's own title. The evidence for these rules SHALL be recorded with its sources and its limits in `docs/resume-practice.md`.

#### Scenario: A rule on limits

- **WHEN** the `content-sections` rules are read
- **THEN** one says that a limit or a missing skill is never written in the resume

#### Scenario: Sources disagree

- **WHEN** published advice differs on a rule, as it does on the headline's title
- **THEN** the evidence document says so and gives the reason for the choice
