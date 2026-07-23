## MODIFIED Requirements

### Requirement: Shared ATS guide constant

`libs/core` SHALL export a single `GUIDE` string constant holding the 2026 recruiter/ATS
standards, so every agent injects identical guidance from one place. `GUIDE` SHALL be produced
by rendering the `resume-knowledge-base` (`buildGuide` over the canonical knowledge base) rather
than authored independently, so the injected guidance and the structured rules share one content
authority and cannot diverge.

#### Scenario: Guide is a single exported source

- **WHEN** any consumer imports `GUIDE` from `@cvgs/core`
- **THEN** it receives the same constant text and there is no second copy in the codebase

#### Scenario: Guide reflects the knowledge base

- **WHEN** `GUIDE` is evaluated
- **THEN** it is the digest rendered from the canonical resume knowledge base, not a
  hand-maintained duplicate of the rules
