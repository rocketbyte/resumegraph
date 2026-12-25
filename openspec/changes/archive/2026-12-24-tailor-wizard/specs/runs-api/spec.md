## MODIFIED Requirements

### Requirement: Create-run endpoint runs analyze and returns the batched form

`apps/api` SHALL expose `POST /runs` that validates a `CreateRunRequest` (resume text + job
text), runs the `analyze` segment, persists a run record keyed by `run_id`, and returns
`{ run_id, match_score, questions[], job?, requirements? }` where `questions` is derived from the
gap report via `deriveQuestions`. All gap questions are returned together (the batched form).

The optional `job` field SHALL be a summary — title, company, seniority, and the de-duplicated
requirement keywords — **projected from the `JobSpec` the analyze segment already produced**. It
SHALL NOT trigger any additional model call, prompt, or output field, and the run's token cost
SHALL be identical with and without it.

The optional `requirements` field SHALL list **every requirement of that `JobSpec`, in its order**,
each with its id, its text, its priority, and the evidence the gap report gave it (`strong`,
`partial` or `none`) — **projected from the `JobSpec` and gap report the analyze segment already
produced**. It SHALL NOT carry the gap report's quoted resume proof or any other resume text, and
it SHALL NOT trigger any additional model call, prompt, or output field.

#### Scenario: A run is created and returns questions

- **WHEN** `POST /runs` is called with a valid resume and job text
- **THEN** it responds with a `run_id`, the `match_score`, and the derived `questions`, and a
  run record is persisted

#### Scenario: The response carries the analyzed job summary

- **WHEN** `POST /runs` completes analysis
- **THEN** the response includes a `job` summary whose title, company, and seniority are those of
  the produced `JobSpec` and whose keywords are drawn from that spec's requirements

#### Scenario: The response lists every requirement with its evidence

- **WHEN** `POST /runs` completes analysis of a posting with requirements the resume proves,
  partly proves and does not prove
- **THEN** the response's `requirements` lists each of them in the spec's order with evidence
  `strong`, `partial` and `none` respectively

#### Scenario: Requirements carry no resume text

- **WHEN** the gap report quotes resume text as proof for a requirement
- **THEN** that requirement's entry in the response carries no proof and no resume text

#### Scenario: The job summary costs no additional tokens

- **WHEN** a run is created
- **THEN** the analyze segment issues exactly the model calls it issued before, with the same
  prompts and the same output schemas

#### Scenario: Invalid request body is rejected at the boundary

- **WHEN** `POST /runs` is called with a body missing `resume_text`
- **THEN** it responds with a 4xx validation error and no run is created and no LLM call is made
