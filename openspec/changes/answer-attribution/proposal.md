# answer-attribution

## Why

The interview asks what the résumé did not prove — "what Terraform have you run?" — and
the candidate answers in their own words. Those words name no employer, because nobody
asks them to. So when the `writer` works the answer into a bullet, it picks an experience
entry to hang it on with nothing to go on but plausibility.

Until #41 that guess was contained: it lived on one tailored résumé, for one posting, and
the candidate reviewed it. #41 removed the containment. A finished run can now be folded
into the career record, and the merge matches **entries** by employer, title and dates
(`matchDeterministically`) — it never re-examines whether a bullet belongs inside the entry
it arrived in. So the writer's guess is copied verbatim into the record, and `provenance`
then attests that a source supports it.

The record has **no TTL by design**. A bullet filed under the wrong employer there is not a
formatting mistake that the next run overwrites; it is a false statement about someone's
working life, made durable, carried into every future tailoring as grounding, and read back
to them as something they told us. It is also precisely the claim a reference check catches.

Which job an experience happened at is not a judgement call and is not derivable from the
answer. It is a fact only the candidate holds. `merge.ts` already refuses to guess at
exactly this class of question — "when the system does not know, it asks" — and this change
applies that rule one step earlier, where the candidate is still in the room.

## What Changes

- **The interview asks where.** Each question carries the roles the run is grounded in, as
  a closed list drawn from the career record. The candidate names one, several, or none of
  them. Nothing is pre-selected: a default here is a guess wearing the candidate's
  confirmation.

- **An answer that names no role can never become a bullet.** "Outside work", "a job not in
  my record", and "across my career" are first-class answers. They may inform the summary
  and the skills; they may not be filed under an employer nobody named. An answer submitted
  with no attribution at all reads the same way — absent is the safe reading, not the
  permissive one.

- **The writer declares what it did, and a wrong declaration does not persist.** The writer
  emits `answer_placements` — entry index plus requirement ids, a closed vocabulary from its
  own input, carrying no prose. A declaration the candidate's attribution does not support
  is rejected into the node's existing repair budget rather than written.

- **Roles are addressed durably.** A role key is derived from employer, title and dates
  through the same normalizers the merge matches on, so attribution and merging can never
  disagree about what "the same job" means, and prepending a new job cannot silently
  re-point an old answer. A key that stops resolving degrades to unplaced — never to a guess.

- **Evidence carries it too**, so #44 can place a confirmed answer at the role it belongs to
  rather than in a flat undifferentiated log.

## Impact

- **Capabilities**: introduces `answer-attribution`. MODIFIES `tailoring-pipeline`
  (the writer's contract and its placement check), `runs-api` (`Question.role_options`,
  `Answer.attribution`), `tailoring-ux` (the "where did you do this?" control), and
  `career-profile` (`EvidenceEntry.attribution`).

- **Adapters/ports**: none. No new port, no new store, no new collection.

- **LLM spend**: **zero additional calls.** The role list is a pure projection of a record
  already read; the check is a pure function. The writer's prompt grows by one short line
  per answer. A rejected placement costs one repair attempt inside the budget the node
  already had — the same bounded mechanism, not a new one, and reported on the span
  (`cvgs.placements_rejected`) so it is visible before it is expensive, which is the lesson
  #11 was authored from.

- **No new LangGraph node.** `profile_structurer` and `profile_merger` (#41) are untouched.
  Attribution is captured from a human and applied by pure functions; there is nothing here
  for a model to decide.

- **PII**: `Answer.attribution` and `EvidenceEntry.attribution` are new personal data — they
  say where someone worked and what they did there — but they name only roles the record
  already holds, so they widen no exposure. They live inside `RunRecord.answers` and
  `CareerProfile.evidence` and inherit those records' owner scope, retention and deletion
  exactly; #28's scope needs no new entry. Role keys are derived from employer/title/dates
  and are therefore PII: they stay server-side and in the owner's own client, never in a
  span attribute, a log line, or a repair message sent back to the model.

## Ordering

Order **42**: after `profile-ingestion` (#41), which is what makes a misplacement durable
and therefore what makes this urgent, and before `profile-first-tailoring` (#43), which
grounds every run in the record and so multiplies the number of answers being placed.
`profile-learning-loop` (#44) consumes the evidence attribution this change adds.

Does **not** depend on `document-composition` (#37). That change mints durable entry ids and
would be the better substrate; the role key is the honest interim, and #37 replaces it in one
function (`roleKey`) when it lands.
