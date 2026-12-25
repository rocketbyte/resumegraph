# Design: assessment-plan-allowance

## Decisions

### 1. Reserve at grading, check at preparing

A "take" a candidate can feel is a score, so the unit is spent when grading succeeds or is
attempted, not when questions are served. Reserving at prepare would charge for reloads, for
abandoned papers and for the service being slow. `prepare` only reads availability and refuses with
`402` when nothing is left. `grade` reserves atomically and releases if the provider or the result
write fails.

The check at prepare is a courtesy, not the gate. Two papers opened with one take left can both
reach grading; the second gets `402`, and the app keeps the answers.

### 2. Idempotent by attempt

The app resends the same `attempt_id` after a failure. `applyAttempt` already ignores a repeat, so
grade skips the reservation when the stored latest attempt carries that id.

### 3. Unlimited is `null` in the catalog

`assessments: null` means no cap. It stays JSON-safe in the catalog and in `UsageView`, where
`assessments_limit: null` and no remaining figure tell the app not to draw a count. `planAllowance`
maps it to `Infinity`, so `decideReservation` needs no second rule. Unlimited plans still count, so
the figure is there if the offer ever changes.

### 4. Credits are excluded by the rule that exists

`decideReservation` only falls back to credits for `run`, so `assessment` is refused at the grant.

## Alternatives

- **A count of `assessment_results`.** Deleting a result would hand the take back, and there is no
  atomic check against concurrent grades.
- **A very large number for Pro.** A number on a page that says unlimited is a future bug.
