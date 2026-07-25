# Tasks: resume-source-library

## 1. Domain (`libs/core`)

- [x] 1.1 Add `SourceResumeSchema` (`id`, `filename?`, `content_type`, `created_at`) and
      `SourceResumeListSchema`; export the inferred types. The summary carries **no** storage ref
      and no resume text.
- [x] 1.2 Extend `ResumeIntakeRequestSchema` with a third variant `{ resume_id }`, and add the
      optional `resume_id` to `ResumeIntakeResponseSchema`.
- [x] 1.3 Add the `SourceResumeStore` port (`record`, `listByOwner(owner, limit)`,
      `getById(owner, id)` returning `null` for a wrong owner) plus the server-only
      `StoredSourceResume` shape that carries `resume_ref`; export from `ports/index.ts`.
- [x] 1.4 Mark the new schemas and port `@pii` (filenames are personal data); state that no resume
      text is stored on the record.

## 2. Persistence (`apps/api`)

- [x] 2.1 Firestore adapter `createFirestoreSourceResumeStore()` over a `resume_sources`
      collection, owner-scoped, ordered `created_at desc`, limit applied server-side.
- [x] 2.2 In-memory adapter for `CVGS_STORE=memory` and tests (`dev/memory.ts` + `testing/`),
      matching the owner-scoping semantics exactly.
- [x] 2.3 Wire `sourceResumeStore` into `RunsDeps`/`buildDeps` with the same memory-vs-Firestore
      selection the other stores use.
- [x] 2.4 `firestore.rules`: deny direct client access to `resume_sources` (server-mediated only);
      add the `(owner_id, created_at desc)` composite index to `firestore.indexes.json`.

## 3. Intake + list endpoints (`apps/api`)

- [x] 3.1 `POST /intake/resume`: after storing bytes, record a source entry and return `resume_id`
      alongside `resume_ref`/`resume_text` — for both the paste and upload variants.
- [x] 3.2 `POST /intake/resume` with `{ resume_id }`: resolve owner-scoped → read the blob →
      extract → return the existing `resume_ref` and the same `resume_id`. 404 for unknown, wrong
      owner, or a missing blob. No new blob, no new record.
- [x] 3.3 `GET /resumes/sources?limit=`: owner-scoped summaries, newest first, `limit` defaulted to
      3 and clamped to 1–10.
- [x] 3.4 Tests: reuse returns the same `resume_ref` and creates no second record; another user's
      id is 404; a stale record (blob deleted) is 404; the list is capped and newest-first; the
      list never contains resume text or a storage ref.

## 4. Web (`apps/web`)

- [x] 4.1 `api.ts`: add `listSourceResumes(limit)` to the resume client and allow the
      `{ resume_id }` intake variant.
- [x] 4.2 `IntakePanel`: delete the paste `Textarea` and the "or paste it" divider.
- [x] 4.3 `IntakePanel`: load the three most recent sources; render them as a single-select
      `radiogroup` of chips under an "or select existing" divider, newest first, omitted when empty
      or when the load fails.
- [x] 4.4 Selection and file are mutually exclusive; Continue is gated on (file **or** selection)
      **and** a job description; submit sends `{ resume_id }` when a chip is selected.
- [x] 4.5 Style the chips on design-system tokens (selected state carries an icon + label, not
      color alone); keyboard: arrows within the group, one tab stop.
- [x] 4.6 Tests: chips render newest-first and capped at three; selecting one enables Continue and
      submits `{ resume_id }`; choosing a file clears a selection and vice versa; no paste field is
      present; a failed list still allows upload.

## 5. Sequencing + docs

- [x] 5.1 ROADMAP: insert this change at #20 and renumber `pii-retention-deletion` → #21,
      `template-gallery-export` → #22, `latex-render-service` → #23.
- [x] 5.2 ROADMAP: extend the retention bullet (#21) to cover the `resume_sources` collection and
      the blobs its rows reference.
- [x] 5.3 `apps/api/README.md`: document `GET /resumes/sources` and the `{ resume_id }` intake
      variant.
- [x] 5.4 `openspec validate resume-source-library --strict` passes.
