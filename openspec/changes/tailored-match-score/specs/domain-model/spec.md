## ADDED Requirements

### Requirement: Post-tailoring match score is derived, not asked of a model

`libs/core` SHALL define a framework-free, pure derivation of a **post-tailoring match score** for a
completed run, computed from data the run already holds: the job specification's requirements and
their priority, the gap report's per-requirement evidence, the candidate's answers, and the writer's
`still_missing` list.

The derivation SHALL NOT make a model call, SHALL NOT read resume text or the content of any answer,
and SHALL yield a single integer in `[0, 100]`.

A requirement SHALL count as **closed** when all of the following hold: the gap report scored its
evidence as `partial` or `none`; the candidate supplied a non-empty answer for it; and the writer did
not report it as still missing. A requirement the writer reported as still missing SHALL NOT count as
closed regardless of whether it was answered.

Requirements SHALL be weighted by their priority, and a `must_have` SHALL carry strictly more weight
than a `nice_to_have`, because a requirement that gets a resume rejected when absent is not worth the
same as one that does not.

The derived score SHALL NOT be lower than the run's pre-tailoring score, and SHALL NOT exceed 100.
The gain over the pre-tailoring score SHALL be bounded by the headroom that score left, so that
closing every weak requirement yields 100 and closing none yields exactly the pre-tailoring score.

The pre-tailoring score in the gap report SHALL remain the model's own judgement of the original
resume and SHALL NOT be re-derived, so that the two numbers a reader compares share an origin.

#### Scenario: Closing weak requirements raises the score

- **WHEN** a completed run's weak requirements were answered and none were reported still missing
- **THEN** the derived score is higher than the run's pre-tailoring score

#### Scenario: Closing every weak requirement reaches full match

- **WHEN** every weak requirement in a run is closed
- **THEN** the derived score is 100

#### Scenario: An unanswered gap earns nothing

- **WHEN** no weak requirement received an answer
- **THEN** the derived score equals the pre-tailoring score

#### Scenario: A requirement the writer could not ground earns nothing

- **WHEN** a weak requirement was answered but the writer reported it as still missing
- **THEN** it does not count as closed and contributes nothing to the score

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

#### Scenario: The derivation reads no personal data

- **WHEN** the score is derived
- **THEN** it uses requirement identifiers, priorities, evidence values, whether an answer is
  non-empty, and the writer's still-missing entries, and reads no resume text or answer content

#### Scenario: The pre-tailoring score is untouched

- **WHEN** a post-tailoring score is derived for a run
- **THEN** the run's gap report score is unchanged and still reflects the original resume
