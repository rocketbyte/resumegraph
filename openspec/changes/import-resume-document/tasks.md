# import-resume-document — Tasks

## 1. Contract (libs/core)

- [x] 1.1 `libs/core`: add `ImportRunRequestSchema` (`{ resume_text }`, non-empty) and
      `ImportRunResponseSchema` (`{ run_id }`) to `runs-contract.ts`, documented as the
      already-extracted text — the file itself is `POST /intake/resume`'s job and stays there.
- [x] 1.2 `libs/core`: add `importedTailoredResume(resume)` beside `blankTailoredResume`, so the
      empty `changes` / `still_missing` / `answer_placements` shape is stated once rather than
      rebuilt in a route.

## 2. API (apps/api)

- [x] 2.1 `apps/api`: add `POST /runs/import` to `routes/runs.ts` — owner-scoped, validated,
      reserving `source_addition` BEFORE the model call and releasing it on failure.
- [x] 2.2 `apps/api`: call the `profileStructurer` already in the composition root; create the run
      with the submitted text as `resume_text` and no `job_text`, so the document's origin is
      `scratch` by the same derivation every other surface reads.
- [x] 2.3 `apps/api`: fall back to the record's or the account's name when the extraction yields a
      blank one, mirroring `POST /runs/blank` — and refuse rather than inventing a placeholder when
      there is no name anywhere.
- [x] 2.4 `apps/api`: assert in `routes/runs.spec.ts` — an owner imports and gets a populated
      document; the document reports `origin: scratch`, no score and no coverage; empty text is
      refused; a spent allowance refuses before the model is called; a failed model call releases
      the reservation; the tailoring allowance is untouched.
- [x] 2.5 `apps/api`: extend `trace-shape.spec.ts` so an import records the run id, the outcome and
      counts, and no name, employer or bullet.

## 3. Web (apps/web)

- [x] 3.1 `apps/web`: add `importRun` to the client in `api.ts`, with typed failures for a spent
      allowance and an unreadable file so the dialog can say which.
- [x] 3.2 `apps/web`: new `ImportResumeDialog` — the existing `Dropzone`, the accepted formats and
      the allowance cost stated before a file is chosen, a progress state while extracting, and a
      distinct message for each failure the spec lists.
- [x] 3.3 `apps/web`: reject a file whose type is not accepted, and one that extracts to too little
      text to be a resume, before any document is created.
- [x] 3.4 `apps/web`: ONE tile, which asks which way. Built as a second tile first and changed by
      request — `ImportResumeCard` and its tile styles are gone, and the logic moved into
      `StartResumeDialog` behind `NewDocumentCard`. The tile is renamed from "Blank resume" to "New
      resume": that rename is what makes asking the question honest, since a control promising
      blank must not then ask whether blank was meant.
- [x] 3.5 `apps/web`: navigate to `/resumes/:id/editor` on success, as the blank tile already does.
- [x] 3.6 `apps/web`: tests — the tile is offered; the dialog states cost and formats before a file
      is chosen; a `.docx` is refused by name; a near-empty extraction is reported as unreadable and
      creates nothing; a spent allowance reads as such; success navigates to the editor.

## 4. Found on review

- [x] 4.1 `apps/web`: `.ui-dropzone` centres its contents, and the neutralising rule had not
      overridden `justify-content`. The card stretches to the tallest in its row and the blank tile
      is taller (it carries the "or tailor one" link), so the import tile's page floated 13px below
      its neighbour's — two page-shaped things side by side, not lining up. Top-aligned; measured
      after, all four tiles report the same page and label tops.
- [x] 4.2 `apps/web`: the dropzone's own drag-over and error states were neutralised along with the
      rest of its chrome, so both are restated against the PAGE — the thing that actually looks like
      a target — rather than left silently missing.

## 5. The one-tile rework

- [x] 5.1 `apps/web`: `StartResumeDialog` — both answers on one screen, the import half a dropzone
      that takes the file in the same act rather than a button opening a second picker.
- [x] 5.2 `apps/web`: neither answer runs while the other is under way, so a press during an upload
      cannot mint a second document nobody asked for.
- [x] 5.3 `apps/web`: the dialog stays open on failure and each failure keeps its own sentence, so a
      candidate can retry without reopening it.
- [x] 5.4 `openspec`: the `resume-library` delta rewritten from "two tiles" to "one offer asks which
      way", with scenarios for asking creating nothing, dismissing creating nothing, and one way at
      a time.

- [x] 5.5 `apps/web`: restate EVERY layout property `.ui-dropzone` sets on the import choice, not
      just the ones that looked wrong first. `flex-direction: column` survived the first pass, so
      that choice stacked its icon above its label while the button beside it kept them inline.
      Measured after: both report `row`/`flex-start`/`flex-start` and identical mark and label
      positions.

## 6. The extraction defect the first real resume exposed

- [x] 6.1 `apps/api`: rebuild PDF text from the text items' POSITIONS instead of `extractText`,
      which returns a page as one flat string. Group by baseline, order each line left to right,
      emit pages top to bottom. The positions were already being read one function away, for link
      recovery.
- [x] 6.2 `apps/api`: a wide horizontal gap becomes two spaces, so a right-aligned date beside a
      company reads as two fields rather than one. A hint; nothing downstream parses it.
- [x] 6.3 `apps/api`: a gap must clear a quarter of a character to be a space at all — treating any
      positive gap as one put a space inside `ssss:`, since producers emit adjacent runs a hair
      apart.
- [x] 6.4 `apps/api`: six tests over a new multi-run PDF generator — the old one draws a single run
      and cannot express a line break, which is the whole subject. Lines stay separate, a line reads
      left to right whatever order it was drawn in, a page reads top to bottom, a column break is
      wider than a word space, baseline jitter does not split a line, and a split run gains no space.
- [x] 6.5 `openspec`: a `resume-intake` delta, because this is not confined to importing — every
      tailoring run has been reading resumes through the same flattening.

## 7. Close-out

- [x] 7.1 `pnpm nx sync:check`, `format:check`, then `lint typecheck test build` — all green.
- [x] 7.2 `openspec validate import-resume-document --strict` — passes.
