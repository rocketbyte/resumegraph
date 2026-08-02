## 1. Move `resumeToText` into the domain (`libs/core`, `apps/web`)

- [x] 1.1 `libs/core/src/lib/resume-text.ts` — move `resumeToText` verbatim from
      `apps/web/src/features/tailor/resumeText.ts`. Pure over `ResumeObject`; no import that is not
      already allowed in `libs/core`.
- [x] 1.2 Move `resumeText.spec.ts` with it, unchanged. Its assertions are the guarantee that the
      relocation moved no bytes; changing one during the move would remove the only evidence.
- [x] 1.3 Export from `libs/core`'s barrel; delete the `apps/web` module and repoint its two callers
      (`ReviewStep`'s copy affordance, `IntakePanel`'s reuse path) at `@cvgs/core`.
- [x] 1.4 Assert in the web test suite that no module under `apps/web` defines a second résumé-to-text
      serializer.

## 2. The record (`libs/core`) — framework-free, depends on nothing internal

- [x] 2.1 `ProfileSourceSchema` — `id`, `kind` (`upload` | `run` | `manual`), `label`, optional
      `ref`, `added_at`. `kind` is a closed enum: an unknown source kind is a source nobody can
      explain.
- [x] 2.2 `ProvenanceEntrySchema` — `{ path, source_ids }`, `path` validated against the same field-
      path vocabulary the presentation overlay uses. A **list**, for the Firestore-merge reason
      recorded for `edits` and `formats`.
- [x] 2.3 `EvidenceEntrySchema` — `id`, `question`, `answer`, optional `run_id`, `captured_at`. No
      transformation on the answer: `min(1)` and nothing else.
- [x] 2.4 `CareerProfileSchema` — `owner_id`, `version` (int ≥ 1), `resume` (`ResumeObjectSchema`),
      `sources`, `provenance`, `evidence`, `created_at`, `updated_at`.
- [x] 2.5 `sourcesFor(profile, path)` and `evidenceFor(profile, run_id)` — pure lookups, so no
      surface walks the lists itself.
- [x] 2.6 `withManualEdit(profile, path)` — returns a profile whose provenance at `path` records the
      manual source, replacing any prior attribution. The rule from the spec, as a function.
- [x] 2.7 Tests: a 40-role record validates; an evidence answer round-trips byte-identically; a
      duplicate provenance path is refused; `withManualEdit` drops the previous attribution;
      `version` below 1 is refused.

## 3. The port (`libs/core`)

- [x] 3.1 `libs/core/src/lib/ports/career-profile-store.ts` — `get(owner)`, `put(profile, base)`,
      `remove(owner)`. Owner required on every operation; no listing operation exists.
- [x] 3.2 `put` returns a discriminated result rather than throwing on conflict — a stale write is
      an expected outcome of normal use, not an exception.
- [x] 3.3 Doc comment naming the distinction from `ProfileStore` (account, #7) and pointing at it, so
      the next reader of `composition.ts` does not have to work it out.

## 4. Persistence (`apps/api`)

- [x] 4.1 `apps/api/src/testing/in-memory-career-profile-store.ts` — the fake, including conflict
      behavior, so every route test runs offline.
- [x] 4.2 `apps/api/src/adapters/firestore-career-profile-store.ts` — `career_profiles/{uid}`. The
      write is a **transaction** that re-reads the version and refuses on mismatch; a read-then-write
      without one is the bug the version field exists to prevent.
- [x] 4.3 Provenance and evidence are written as arrays, replaced wholesale — never merged. Assert
      it: write a profile with two provenance entries, write one with one, read back one.
- [x] 4.4 Wire into `composition.ts` beside the existing stores, and through the telemetry decorator
      so its operations are traced with the collection and operation names only — no argument, ever.
- [x] 4.5 Firestore rules: `career_profiles/{uid}` is not client-readable. Same reasoning already
      recorded for the run and payment collections — the API is the only reader.

## 5. The API (`apps/api`)

- [x] 5.1 `GET /career-profile` — owner-scoped; `404` when none exists. Explicitly not an empty
      record: #40 needs to tell "never built" from "built and blank".
- [x] 5.2 `PUT /career-profile` — full replacement, carrying `base_version`; `409` on conflict;
      `400` when the record does not validate. Increments `version` and stamps `updated_at` on the
      server, never from the request.
- [x] 5.3 `DELETE /career-profile` — hard delete of the record; `204` whether or not one existed, so
      the response discloses nothing.
- [x] 5.4 Route tests: another owner gets the same `404` as an absent profile; a stale `PUT` leaves
      the record untouched; `version` cannot be set from the request body; `owner_id` in the body is
      ignored rather than trusted.
- [x] 5.5 Assert the routes are absent from the metering path and call no LLM dependency — the fake
      LLM records zero calls across the whole suite.

## 6. Retention (`openspec`)

- [x] 6.1 Add `career_profiles` to `pii-retention-deletion` (#28)'s scope in `ROADMAP.md`: account
      deletion deletes the profile, and the record is the one collection with **no TTL by design**.
- [x] 6.2 State in the same note that `DELETE /career-profile` exists so a candidate can drop the
      record without dropping the account, and that #40 must surface it.

## 7. Verification

- [x] 7.1 `openspec validate career-profile-core --strict` passes.
- [x] 7.2 `pnpm nx affected -t lint typecheck test build` passes; `format:check`, `sync:check` clean.
- [x] 7.3 Against the emulator: create, read, conflict, delete — the adapter's first real run, per
      the practice `deploy-readiness` established.
- [ ] 7.4 Confirm nothing user-facing changed: the tailoring flow, the editor and the documents list
      behave exactly as before, because nothing yet reads the new record.
