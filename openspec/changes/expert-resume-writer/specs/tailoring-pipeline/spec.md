## MODIFIED Requirements

### Requirement: Faithful agent behavior ported from the prototype

The node prompts SHALL preserve the reference prototype's behavior: `job_analyst` splits
compound requirements and marks `must_have` only when absence would reject the resume;
`gap_analyst` is strict (evidence `strong` requires explicit resume proof, not an adjacent
skill), drafts exactly one question per weak requirement, and never assumes the candidate
lacks experience; `writer` covers every groundable `must_have` using the posting's keywords
verbatim.

Each node's system prompt SHALL include the guide rendered by `buildGuide` from the canonical
knowledge base for the dimensions that node uses — `job_analyst` the skills and keywords rules,
`gap_analyst` the skills, keywords and impact rules, and `writer` every dimension except the
layout (`format-ats`) rules the template owns — with no
separately maintained copy of any rule.

`job_analyst` SHALL also describe the role's profession and up to five ways a recruiter in that
field judges results. `gap_analyst` SHALL use them to ask questions a recruiter in that field
would ask — about scope, tools and results in the field's own measures, in plain words, one
answerable question per weak requirement, never leading.

Fidelity SHALL extend to the **field-level guidance** the prototype carried on its structured
output: the per-field descriptions on the LLM-facing schemas are part of the ported prompt
surface, not incidental documentation.

#### Scenario: Gap analyst asks one question per weak requirement

- **WHEN** `gap_analyst` scores a requirement as `partial` or `none`
- **THEN** that requirement's `Match` carries exactly one non-empty `question`

#### Scenario: Strong evidence carries no question

- **WHEN** `gap_analyst` scores a requirement as `strong`
- **THEN** that requirement's `Match` has an empty `question`

#### Scenario: Each node receives its slice of one guide

- **WHEN** any node builds its system prompt
- **THEN** it includes `buildGuide` rendered for that node's dimensions from the canonical
  knowledge base, and the writer's includes every rule except the layout rules

#### Scenario: The role profile reaches the later nodes

- **WHEN** `job_analyst` returns a role profile
- **THEN** `gap_analyst` and `writer` receive it inside the job spec, with no extra model call

### Requirement: Never invent experience

The `writer` SHALL ground every statement only in the source resume or the candidate's
answers. Any requirement that cannot be honestly grounded SHALL be reported in
`still_missing` and MUST NOT appear as fabricated content in `resume_object`. The pipeline
MUST NOT invent an employer, title, date, degree, or metric.

The pipeline SHALL verify, without a model call, that every figure in the headline, the summary
and the bullets appears in the resume text or the candidate's answers — except a years-of-
experience figure the entries' own dates support — and that every employer, job title, year,
certification and school appears in the resume text, the answers or the grounding record. A
violation SHALL be returned to the writer within its bounded repair budget, identified by
location only, and SHALL NOT be persisted.

A skill the resume, the answers and the record never mention SHALL be removed from the skills
and the per-role technologies without a model call; the posting's keywords SHALL NOT count as
evidence for a skill.

#### Scenario: Ungroundable requirement goes to still_missing

- **WHEN** a `must_have` requirement has no support in the resume and no answer covering it
- **THEN** it appears in `still_missing` and no fabricated experience for it appears in
  `resume_object`

#### Scenario: Answered gap is worked into the real role

- **WHEN** the candidate's answer supplies real experience for a weak requirement
- **THEN** the `writer` incorporates it into the appropriate existing experience entry and
  records it in `changes`

#### Scenario: An unsourced figure is sent back

- **WHEN** the writer returns a bullet with a figure found in neither the resume nor the answers
- **THEN** the writer is asked to correct that location, and the correction contains no resume
  text

#### Scenario: A promotion the candidate never had is sent back

- **WHEN** the writer returns a job title with words the resume does not use for it
- **THEN** the writer is asked to correct that title within the repair budget

#### Scenario: Years of experience read off the dates are accepted

- **WHEN** the summary states the number of years the entries' dates span
- **THEN** the figure is accepted, and a larger one is sent back

#### Scenario: A stuffed skill is removed

- **WHEN** the writer lists a posting keyword the candidate never mentioned as a skill
- **THEN** the stored resume does not list it, and no model call is made to remove it

#### Scenario: An unknown employer is sent back

- **WHEN** the writer returns an experience entry whose employer is not in the resume or the
  grounding record
- **THEN** the writer is asked to correct it within the repair budget

## ADDED Requirements

### Requirement: Experience is organized by relevance within a bullet budget

The writer SHALL keep every role with its employer, title and dates in reverse-chronological
order, and SHALL order each role's bullets by relevance to the posting, rewriting them in plain
language, merging duplicates and cutting bullets that do not support the target role.

Each role SHALL carry at most a bullet budget set by its position and recency: six for the
current or most recent role, five for the second, four for others that ended within the last ten
years, and two for roles that ended earlier. The pipeline SHALL enforce the budget after
generation by keeping a role's first bullets and every bullet written from an answer, in order,
and re-indexing answer placements. It SHALL NOT remove or reorder roles.

#### Scenario: An old role is trimmed to its budget

- **WHEN** the writer returns four bullets for a role that ended more than ten years ago
- **THEN** the stored resume carries its first two bullets

#### Scenario: A bullet written from an answer survives trimming

- **WHEN** a role is over its budget and one of its later bullets was written from an answer
- **THEN** that bullet is kept, and its placement points at its new position

### Requirement: Writer quality is measured without a model call

The writer node SHALL record, as counts on its unit of work, the must-have keyword coverage of the
tailored resume, the share of roles whose first bullet proves a must-have (among roles that prove
one), the number of jargon phrases, first-person pronouns, the summary's word count, the bullets
trimmed to budget, the skills removed, and the unsupported figures, employers, titles, dates,
certifications and schools found. These SHALL
be computed by pure functions and SHALL carry no resume text.

#### Scenario: Signals are counts only

- **WHEN** the writer finishes
- **THEN** its span carries the quality counts and none of the resume's text
