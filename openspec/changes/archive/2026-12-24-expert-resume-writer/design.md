# expert-resume-writer — Design

## Principles

1. **No new model calls.** Quality comes from better briefs to the three calls we already pay for,
   and from deterministic code around them. A reviewer/critic pass was considered and rejected:
   it is a second writer-sized call on the most expensive node.
2. **Tell the model; verify in code; measure in production.** Every rule the model is given is
   either checked by a pure function (and repaired if it is a honesty rule) or recorded as a
   signal (if it is a style rule). Style rules are never repaired — a repair is a full-price call.
3. **One authority for numbers.** The bullet budget and the jargon list live as constants in
   `libs/core`; the knowledge-base statements the model reads interpolate them, so the rule and
   the check cannot drift.

## Role profile

`JobSpec.role_profile = { field: string, success_measures: string[] }`, defaulted empty.
Produced by `job_analyst` in the same call. The field description asks for at most five short
noun phrases; the prompt renderer slices to five rather than the schema rejecting a sixth (a
`maxItems` the provider does not enforce is a repair). It reaches `gap_analyst` and the writer
inside the job spec JSON they already receive, so no plumbing changes.

## Bullet budget

| position (reverse-chronological)           | max bullets |
| ------------------------------------------ | ----------: |
| current or most recent role                |           6 |
| second                                     |           5 |
| others that ended within the last 10 years |           4 |
| roles that ended more than 10 years ago    |           2 |

Maximums, never targets: the writer is told not to pad. Enforcement keeps the first bullets (the
writer is told to order by relevance) plus every bullet an `answer_placement` points at, preserves
order, and re-indexes placements. Roles are never removed or reordered — dropping employment
creates gaps a recruiter asks about, and order is the reverse-chronological rule.

## Figure and employer verification

- A **figure** is a number with an optional unit (`%`, `x`, `k`, `M`, `B`, currency). Both sides
  are normalised: thousands separators, `million/thousand/billion`, `percent`, `times`, and number
  words one–twenty. Four-digit years are ignored. A figure in the summary or a bullet must equal
  (by value and unit class) a figure in the resume text or the answers.
- An **employer** must appear in the resume text (alphanumeric-normalised substring) or in the
  grounding record.
- Violations are combined with placement violations into one correction, sent through the existing
  `callWithRepair` verify hook. The correction names locations only.

Derived figures ("cut from 10 to 4 days" → "60%") are rejected on purpose: a derived percentage
is a claim the candidate never made. The writer is told this.

## Titles, dates, certifications, schools, skills

Checked by words, after lowercasing and expanding common abbreviations (`Sr.` → senior) and
technology aliases (`K8s` → kubernetes):

| fact          | rule                                                 | on violation |
| ------------- | ---------------------------------------------------- | ------------ |
| job title     | every word appears in the sources                    | repair       |
| dates         | each start/end year appears in the resume or record  | repair       |
| certification | at least 60% of its words appear                     | repair       |
| school        | at least 60% of its words appear                     | repair       |
| skill / tech  | at least one of its words appears (posting excluded) | dropped      |

Skills are dropped rather than repaired: it is the cheapest correct outcome, and a lenient
any-word match keeps "Amazon Web Services (AWS)" for a resume that says "AWS".

Years of experience: the span from the earliest entry start to now, and one less, are accepted
figures — the dates are already verified, so the number is derived from checked facts.

## Quality signals (span attributes, counts only)

`cvgs.must_have_keyword_coverage` (0–100), `cvgs.lead_bullet_relevance` (0–100),
`cvgs.jargon_phrases`, `cvgs.first_person`, `cvgs.summary_words`, `cvgs.bullets_trimmed`,
`cvgs.skills_dropped`, and one `cvgs.unsupported_*` / `cvgs.unsourced_figures` /
`cvgs.unknown_employers` count per kind of fact.
These are the metrics to watch after deploy; a regression in coverage or a rise in repairs is
the signal to revisit the brief or the writer tier (`CVGS_WRITER_MODEL`).

## Guide slices

| node          | dimensions                                      |
| ------------- | ----------------------------------------------- |
| `job_analyst` | skills-keywords                                 |
| `gap_analyst` | skills-keywords, impact-quantification          |
| `writer`      | all but `format-ats` (layout is the template's) |

`GUIDE` (all dimensions) stays exported for the cover letter and for display.

## Risks

- **False-positive figure checks cost a repair.** Mitigated by normalisation and by ignoring
  years; measured by `cvgs.unsourced_figures` and the existing attempts count.
- **Haiku's field knowledge** could be shallow for niche professions. The profile is advisory;
  empty is a valid value and degrades to today's behaviour.
