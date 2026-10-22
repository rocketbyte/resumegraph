## MODIFIED Requirements

### Requirement: Gap report schema

`libs/core` SHALL define a Zod `GapReport` schema containing a `match_score` integer
constrained to 0–100, a `verdict` string, a `matches` array of `Match` items, and a `roles`
array. Each `Match` MUST reference a `requirement_id`, an `evidence` value of exactly `strong`,
`partial`, or `none`, an optional verbatim `resume_proof`, and a `question` that is
non-empty when evidence is `partial` or `none` and empty when evidence is `strong`.

`roles` SHALL list the roles the audited resume holds — employer, title, start and end, as the
resume states them, in the same fields and date format as a resume's experience entry — and SHALL
default to empty, so that a report stored before it existed parses unchanged.

The conditional `question` rule cannot be expressed in JSON Schema and is erased when the
schema is converted for structured output. The schema SHALL therefore ALSO state that rule —
and the intent of `match_score`, `resume_proof`, `question` and `roles` — as field descriptions
that survive JSON-Schema conversion, so the model is instructed in the rule rather than only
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

#### Scenario: A report stored before roles existed still parses

- **WHEN** a stored `GapReport` without `roles` is parsed
- **THEN** parsing succeeds with `roles` empty

### Requirement: Post-tailoring match score is derived, not asked of a model

`libs/core` SHALL define a framework-free, pure derivation of a **post-tailoring match score** for a
completed run, computed from data the run already holds: the job specification's requirements, their
priority and keywords, the gap report's per-requirement evidence, the candidate's answers, the
writer's `still_missing` list, and the tailored resume's text.

The derivation SHALL NOT make a model call, SHALL NOT read the content of any answer, SHALL read the
tailored resume's text only to find the requirements' keywords in it, and SHALL yield a single
integer in `[0, 100]`.

A requirement SHALL count as **reported missing** when a `still_missing` entry names its id, its
text or any of its keywords, as a whole term. A requirement SHALL count as **closed** when all of
the following hold: the gap report scored its evidence as `partial` or `none`; the candidate supplied
a non-empty answer for it; it is not reported missing; and one of its keywords appears, as a whole
term, in the tailored resume's text. A requirement reported missing SHALL NOT count as closed
regardless of whether it was answered.

Requirements SHALL be weighted by their priority, and a `must_have` SHALL carry strictly more weight
than a `nice_to_have`, because a requirement that gets a resume rejected when absent is not worth the
same as one that does not.

The derived score SHALL NOT be lower than the run's pre-tailoring score, and SHALL NOT exceed 100.
The gain over the pre-tailoring score SHALL be bounded by the headroom that score left, so that
closing every weak requirement yields 100 and closing none yields exactly the pre-tailoring score.

The pre-tailoring score in the gap report SHALL remain the model's own judgement of the original
resume and SHALL NOT be re-derived, so that the two numbers a reader compares share an origin. The
score sent when the writer finishes SHALL be the same number a later read derives.

#### Scenario: Closing weak requirements raises the score

- **WHEN** a completed run's weak requirements were answered, none were reported still missing, and
  their keywords appear in the tailored resume
- **THEN** the derived score is higher than the run's pre-tailoring score

#### Scenario: Closing every weak requirement reaches full match

- **WHEN** every weak requirement in a run is closed
- **THEN** the derived score is 100

#### Scenario: An unanswered gap earns nothing

- **WHEN** no weak requirement received an answer
- **THEN** the derived score equals the pre-tailoring score

#### Scenario: A requirement the writer could not ground earns nothing

- **WHEN** a weak requirement was answered but the writer reported it as still missing, in words
  that name only one of its keywords
- **THEN** it does not count as closed and contributes nothing to the score

#### Scenario: An answer that never reached the page earns nothing

- **WHEN** a weak requirement was answered and not reported missing, but none of its keywords
  appears in the tailored resume
- **THEN** it does not count as closed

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

#### Scenario: The derivation reads no answer content

- **WHEN** the score is derived
- **THEN** it uses requirement identifiers, priorities, keywords, evidence values, whether an answer
  is non-empty, the writer's still-missing entries, and whether the keywords appear in the tailored
  text, and reads no answer content

#### Scenario: The pre-tailoring score is untouched

- **WHEN** a post-tailoring score is derived for a run
- **THEN** the run's gap report score is unchanged and still reflects the original resume
