## 1. The merge, as data and as arithmetic (`libs/core`) — no model, no framework

- [ ] 1.1 `MergePlanSchema` — per incoming entry: `new` or `same_as: <existing_id>`; per incoming
      bullet: `new` or `duplicate_of: <existing_id>`. **No string field anywhere in the shape.** The
      guarantee is the type; a field for prose would be the whole defect.
- [ ] 1.2 `ConflictSchema` — `{ existing_id, incoming_id, field, existing_value, incoming_value }`.
      Values are carried so the candidate can choose; the plan itself still carries none.
- [ ] 1.3 `validatePlan(plan, existing, incoming)` — every referenced id must exist in the inputs.
      Rejects the plan **in full**; there is no partial application.
- [ ] 1.4 `normalizeEmployer` / `normalizeTitle` / `normalizeBullet` — the documented normalization
      rules, each with the cases that motivated it in the test.
- [ ] 1.5 `matchDeterministically(existing, incoming)` → `{ plan, residue }`. Employer + title +
      dates agree ⇒ matched; bullets identical after normalization ⇒ duplicate.
- [ ] 1.6 `applyMergePlan(profile, incoming, plan, source)` — pure. Copies strings; composes none.
      Updates provenance so a fact from two sources carries both.
- [ ] 1.7 The property test that is the point of the whole change: for arbitrary inputs and any valid
      plan, **every string in the result appears in one of the inputs**.
- [ ] 1.8 Tests: an identical re-upload yields an empty residue; a differing end date yields a
      conflict and leaves the stored value; an unknown id fails the plan; provenance accumulates.

## 2. The nodes (`libs/agents`)

- [ ] 2.1 `profile_structurer` — résumé text → `ResumeObject`. Grounded in the document only: no
      role, bullet or date it does not contain, missing fields left missing. Reuses the **extractor**
      routing tier; this is extraction, not writing.
- [ ] 2.2 `profile_merger` — takes only the residue and emits a `MergePlan`. Its structured output
      schema is `MergePlanSchema`, so the closed identifier vocabulary is enforced by the same
      mechanism every other node's output is.
- [ ] 2.3 Both report through the existing `Tracer` port with **counts only** — entries in, residue
      size, matches out. No title, no employer, no bullet, ever.
- [ ] 2.4 Prompt caching on the same breakpoint rule #11 established.
- [ ] 2.5 Offline tests with the fake LLM, including: a merger returning an id that was not in its
      input is rejected, and an empty residue calls no model.

## 3. Pending merges (`libs/core`, `apps/api`)

- [ ] 3.1 `PendingMergeSchema` — id, owner, both résumés, plan, conflicts, `expires_at`.
- [ ] 3.2 `PendingMergeStore` port; in-memory fake; Firestore adapter with a TTL policy **from the
      start**, not retrofitted.
- [ ] 3.3 `MergeSummary` — counts of new / matched / conflicting, plus the conflicts. This, not the
      résumés, is what the API returns.
- [ ] 3.4 Test that the summary carries no résumé content beyond the conflicting values themselves.

## 4. Metering and the catalog (`libs/core`, `apps/api`)

- [ ] 4.1 Plan catalog: `source_additions` per plan, as data, beside the run allowance.
- [ ] 4.2 `UsageMeter` gains a second counter. Reserve/release mirror the run path exactly — same
      transaction, before the spend, released on failure.
- [ ] 4.3 `GET /usage` reports both allowances; the plan card, settings and the marketing pricing
      section render both from the catalog.
- [ ] 4.4 Tests: exhausting one allowance does not affect the other; a refused addition calls no
      model; a failed addition releases its reservation.

## 5. The API (`apps/api`)

- [ ] 5.1 `POST /career-profile/sources` — accepts an upload (the existing intake shape) or
      `{ run_id }`. Reserves, structures if needed, matches, calls the merger only on a non-empty
      residue, stores the pending merge, returns the summary.
- [ ] 5.2 `GET /career-profile/merges/:id` — the summary and conflicts, owner-scoped.
- [ ] 5.3 `POST /career-profile/merges/:id/apply` — carries the resolutions and the profile's
      `base_version`; applies purely; writes through #39's versioned write; deletes the pending
      merge.
- [ ] 5.4 `DELETE /career-profile/merges/:id` — discard.
- [ ] 5.5 Owner scoping: another owner's run id, and another owner's merge id, both answer exactly as
      a non-existent one.
- [ ] 5.6 A merge applied after the record moved on is refused with the conflict response, not
      merged over.

## 6. The surface (`apps/web`)

- [ ] 6.1 Global resume gains **Add a résumé** — upload, or pick from finished runs. The empty state
      from #40 gains its second entry, which until now was deliberately absent.
- [ ] 6.2 The review screen: what is new, what matched, what conflicts. A clean merge with no
      conflicts is one glance and one button — the common case must not cost a decision.
- [ ] 6.3 Conflict resolution: both values, the source of each, and a choice. No default selected —
      a pre-selected value is the heuristic this change refused, wearing a radio button.
- [ ] 6.4 Discard is as easy as apply, and applying reports what changed.
- [ ] 6.5 Allowance exhausted: what ran out, and what it does not affect (tailoring still works).
- [ ] 6.6 Tests: clean merge, conflicting merge, discarded merge, exhausted allowance, and a merge
      refused because the record moved on.

## 7. Retention (`openspec`)

- [ ] 7.1 Add the pending-merge collection to `pii-retention-deletion` (#28)'s scope: it is the one
      record here with a TTL, and account deletion removes any outstanding merges.

## 8. Verification

- [ ] 8.1 `openspec validate profile-ingestion --strict` passes.
- [ ] 8.2 `pnpm nx affected -t lint typecheck test build` passes; `format:check`, `sync:check` clean.
- [ ] 8.3 Measure, do not estimate: run a real ingestion of a two-page résumé against a populated
      record and record the token counts per node, in the way #11 established. Compare against the
      priced expectation and write the number down.
- [ ] 8.4 In a browser: add a previous run (expect zero model calls), add a document that overlaps it
      (expect matches and at least one conflict), resolve, apply, and confirm the sources panel now
      shows a record built from two sources with shared provenance.
- [ ] 8.5 Confirm no span, log line or error report from this path contains résumé text.
