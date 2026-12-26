# ai-benchmark Specification

## Purpose

A repeatable measurement of what every AI step costs, how long it takes and how good its result is, so a change to a prompt or a model is decided on evidence.

## Requirements

### Requirement: Every AI step is measured with the product's own code

The benchmark SHALL run all seven steps through the same pipeline and model adapter the product uses. For every attempt it SHALL record the step, model, settings, uncached input, cache-read, cache-write and output tokens, time to first token, total time, and whether the attempt was accepted.

#### Scenario: A corrected answer

- **WHEN** a step's first answer is rejected and its second accepted
- **THEN** the step's tokens, cost and time include both attempts

### Requirement: The benchmark uses only made-up people

Its resumes, postings and answers SHALL be invented. Results committed to the repository SHALL contain numbers only.

#### Scenario: Committing results

- **WHEN** a run's results are saved for the report
- **THEN** they hold no resume, posting, answer or model output

### Requirement: Spending is limited and approved

The benchmark SHALL require an explicit spending limit, SHALL be able to print an estimate without calling a model, and SHALL NOT start a call that could exceed the limit. It SHALL NOT run in CI. Its first paid run SHALL have the owner's approval.

#### Scenario: The limit is reached

- **WHEN** the next call could pass the limit
- **THEN** the run stops, keeps what it measured and says it is incomplete

### Requirement: The baseline comes before any optimization

A baseline SHALL be recorded on the prompts, schemas, models and settings in use before this change, and nothing that alters what a model receives SHALL be merged until it exists. The final measurement SHALL use the same cases, repeats and prices.

#### Scenario: Comparing before and after

- **WHEN** the final run is compared with the baseline
- **THEN** only the product's configuration and code differ between them

### Requirement: A candidate is adopted only if quality holds

A model, setting or prompt change SHALL be adopted for a step only when its results pass that step's quality gate, and among those that pass the cheapest SHALL be chosen. A change that saves money and fails its gate SHALL be rejected and recorded with the reason.

#### Scenario: A detail nobody stated

- **WHEN** a cheaper writer adds work the candidate never described more often than the baseline, even with no invented number or employer
- **THEN** it is not adopted for the writer

#### Scenario: Shorter by leaving things out

- **WHEN** a writer's resumes keep fewer of the figures, tools and names the candidate stated, by more than the baseline's own repeats differ
- **THEN** it is not adopted for the writer

#### Scenario: Cheaper but less accurate

- **WHEN** a cheaper model gives wrong "strong" evidence more often than the baseline
- **THEN** it is not adopted for the gap analysis, and the report says why

### Requirement: Saved outputs can be scored again

When a measure that needs no judge is added or changed, the benchmark SHALL be able to score the outputs of earlier runs again without calling a model, so that every version is compared by the same measures. Scoring again SHALL keep what the judges found.

#### Scenario: A measure added after the baseline

- **WHEN** a new measure is added and an earlier run's outputs are scored again
- **THEN** its results gain the new measure, no model is called, and its judged measures are unchanged

### Requirement: The report shows before, after and percentage per step

The report SHALL show, for each step and for a whole tailoring, tokens by type, cost with a cold and a warm cache, time and quality, each with its value before, its value after and the percentage change. It SHALL also compare tokens counted by one tokenizer, so a change of tokenizer is not reported as a change in text. It SHALL state the prices and their date, the number of cases and repeats, and every target that was missed.

#### Scenario: Reading the result

- **WHEN** the owner opens the report
- **THEN** each of the seven steps has its before, after and percentage for tokens, cost and time

#### Scenario: A missed target

- **WHEN** a target was not reached
- **THEN** the report says which one and why

### Requirement: The writer is measured for what a recruiter would hold against a resume

The benchmark SHALL measure, for every resume, the skills listed more than once, the share of the summary copied from the bullets, and the phrases that state a limit of the candidate. A writer worse than the baseline on any of them, by more than the baseline's own repeats differ, SHALL fail its gate.

#### Scenario: Better on keywords, worse to read

- **WHEN** a writer covers more keywords and copies more of its bullets into the summary than the baseline
- **THEN** it fails its gate, and the report shows which measure got worse
