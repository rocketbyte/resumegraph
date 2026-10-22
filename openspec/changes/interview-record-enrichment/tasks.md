## 1. Addressing the bullet an answer produced (`libs/core`)

- [x] 1.1 `AnswerPlacement` gains `bullet_index` (optional on read, so runs written before
      this parse unchanged and yield nothing to harvest). `bullets` stays `string[]`: the
      side-channel exists precisely so templates, paginator, editor and serializer do not move.
- [x] 1.2 `placementViolations` validates the index against the entry's own bullets and
      reports `unknown_bullet`, reusing the existing repair path rather than a second one.
- [x] 1.3 Tests: valid index accepted, out-of-range rejected, absent index tolerated.

## 2. Harvest and apply — pure, no LLM, no I/O (`libs/core`)

- [x] 2.1 `harvestAnswerBullets(tailored, placements, attributions)` → `{ role_key, bullet,
requirement_id }[]`. Only answers attributed to a role; nothing for `outside_work`,
      `general`, `role_not_in_record` or an absent attribution.
- [x] 2.2 `applyEnrichment(profile, harvest, source)` → the new record. Adds each bullet at
      the role its key resolves to, drops one the role already states after `normalizeBullet`,
      and records the run as a `ProfileSource` with `ref = run_id`.
- [x] 2.3 Idempotency: applying the same run again replaces that source's contribution
      rather than appending. Keyed by `ProfileSource.ref`.
- [x] 2.4 A role key that no longer resolves yields nothing — `reconcileAttribution`'s rule,
      not a second interpretation of it.
- [x] 2.5 Property test in the shape `merge.spec.ts` uses: every string in the result appears
      in an input. Plus: applying twice equals applying once.

## 3. Wiring it into the end of a run (`apps/api`)

- [x] 3.1 After the writer's result is stored and streamed, harvest and apply. Failure here
      never fails the run — the candidate has their resume; the record is retried next time.
- [x] 3.2 Optimistic-concurrency write through `CareerProfileStore.put`; a conflict re-reads
      and re-applies rather than clobbering.
- [ ] 3.3 Residue only: when normalized comparison cannot settle a bullet, one
      `profile_merger` request per run, given that role's bullets rather than the record.
      No residue ⇒ no call. NOT YET BUILT: today every bullet the normalized comparison
      cannot settle is treated as new, so a reworded restatement is added rather than
      merged. That is the bounded limit decision 3 records; the merger consult is the
      next slice.
- [x] 3.4 Unmetered. `source_additions` bounds document structuring; this structures nothing
      and charging for keeping what the candidate just said would discourage the loop the
      product depends on.
- [x] 3.5 Telemetry: counts only — bullets harvested, dropped as duplicates, merger consulted.
      Never a bullet, an employer or a requirement.

## 3b. A first tailoring creates the record (`apps/api`)

- [x] 3b.1 No record, or one with no content, is seeded from `tailored.resume_object`
      verbatim. Nothing to merge against ⇒ no plan, no conflict, no review, no model call.
- [x] 3b.2 `seededProvenance` moved to `libs/core` and shared with the ingestion route: a
      record can now be seeded from two places, and two answers to "what does this source
      support" would drift apart.
- [x] 3b.3 An existing-but-empty record is updated at its own version, not recreated.
- [x] 3b.4 Tests: created from the generated resume exactly; created even when the answer
      was tied to no role; an empty record is filled and its version advances. (3 tests)

## 4. Grounding a run on the record (`apps/api`)

- [x] 4.1 `POST /runs` accepts a source: the record (default when one has content) or a
      supplied document. The previous request shape keeps working for a deprecation window.
- [x] 4.2 Record path serializes with `resumeObjectToText` and makes **no** extraction call.
- [x] 4.3 Role options come from whatever the run is grounded in (#42's `roleOptions`).
- [x] 4.5 Web: the intake leads with the record and hides the document intake behind a
      single "use a different resume" checkbox. Unchecking clears whatever was chosen, so a
      collapsed section cannot leave a source armed. `start(null, …)` sends no document —
      the server reads the record rather than the client posting it back, which would widen
      PII exposure to buy nothing.
- [x] 4.4 Tests: record default, explicit upload wins, no record ⇒ document required,
      no extraction call on the record path.

## 5. Offering an upload to the record (`apps/api`, `apps/web`)

- [ ] 5.1 A run grounded on a supplied document is marked as such, so the review knows to offer.
- [ ] 5.2 Accepting calls `POST /career-profile/sources` with that run's **original document**
      — #41's existing proposal, review, conflicts and allowance. No second merge path.
- [ ] 5.3 Declining writes nothing and consumes no allowance.
- [ ] 5.4 Tests: offer appears only for document-grounded runs; declining is free; accepting
      lands on the merge review.

## 6. Saying what happened (`apps/web`)

- [ ] 6.1 The review states which roles gained experience from the interview, and links to
      the record. Counts and role names only — no bullet text repeated back.
- [ ] 6.2 The upload offer sits beside it, clearly the thing that has NOT happened yet.
- [ ] 6.3 Tests: disclosure appears when enrichment happened and not when it did not.

## 7. Verification

- [ ] 7.1 `nx run-many -t lint typecheck test build`, with credentials removed so it matches CI.
- [ ] 7.2 A real run against a populated record: confirm zero added model calls when the rules
      settle, and record the token delta against the #11 baseline. This is the number that
      decides whether the harvest-don't-regenerate decision held.
- [ ] 7.3 Confirm the cached prefix behaves as decision 5 predicts across two runs with no
      record change between them.
