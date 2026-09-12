# library-document-identity — Tasks

## 1. Domain (libs/core)

- [x] 1.1 `libs/core`: add `DocumentNameSchema` — trimmed string, 1–80 characters, no control
      characters — beside `DocumentOriginSchema` in `runs-contract.ts`, with the empty string
      handled as "clear the name" by the route rather than by the schema.
- [x] 1.2 `libs/core`: add optional `name` to `RunSummarySchema` and `RunViewSchema`, documenting
      why it is optional (stored runs and older clients) and that absent means "derive the title".
- [x] 1.3 `libs/core`: project `name` in `toRunSummary` (`run-summary.ts`) and update the key-set
      assertion in `run-summary.spec.ts` deliberately, with a comment recording that a listing now
      carries one candidate-authored free-text field and why that is bounded.
- [x] 1.4 `libs/core`: add `documentTitle(summary)` — `name ?? role ?? dated-from-scratch title` —
      so the library, the editor and search cannot disagree about what a document is called.
      Framework-free, date formatting supplied by the caller.
- [x] 1.5 `libs/core`: unit-test `documentTitle` across all four cases (named, tailored unnamed,
      scratch unnamed, tailored with no parsed role).

## 2. API (apps/api)

- [x] 2.1 `apps/api`: add `PUT /runs/:id/name` in `routes/runs.ts`, mirroring
      `PUT /runs/:id/presentation` — owner-scoped, validated against `DocumentNameSchema`, writing
      only the name through the existing `RunStore.update`.
- [x] 2.2 `apps/api`: make a non-owner's request indistinguishable from a missing run, matching the
      existing owner-scoping requirement in `runs-api`.
- [x] 2.3 `apps/api`: handle the empty name as a clear, so the stored field is removed rather than
      set to an empty string.
- [x] 2.4 `apps/api`: assert in `routes/runs.spec.ts` that the route is unmetered and calls no
      model, alongside the owner-scoping and validation cases.
- [x] 2.5 `apps/api`: extend `trace-shape.spec.ts` so a naming request records the run id and
      outcome and no name text, including the rejected-name path.

## 3. Library screen (apps/web)

- [x] 3.1 `apps/web`: add `renameRun` to `ResumeClient` in `api.ts`.
- [x] 3.2 `apps/web`: title `DocumentCard` from `documentTitle`, replacing the inline
      `target_role ?? …` fallback, and update the stretched link's `aria-label` to match.
- [x] 3.3 `apps/web`: no origin badge on the card. Built first as a `From scratch` badge beside the
      status; removed on review — it wrapped to two lines in the footer and repeated what the dated
      title already said. The title carries the distinction.
- [x] 3.4 `apps/web`: add Rename to `DocumentCardMenu` — an inline dialog using the existing
      `Dialog` primitive, optimistic on success, leaving the dialog open and saying so on failure,
      as the delete action already does.
- [x] 3.5 `apps/web`: lift the origin filter into `Resumes.tsx` as a `SegmentedControl`
      (All / Tailored / From scratch).
- [x] 3.6 `apps/web`: remove the status filter. Built first as a compact select beside the origin
      pills; removed on review — it ran past the edge of the viewport, and status is already on every
      card. See design decision 4.
- [x] 3.7 `apps/web`: move both filters into the URL via `useSearchParams` beside the existing `q`,
      with unrecognised values falling back to "all".
- [x] 3.8 `apps/web`: match the search term against the displayed title as well as `target_role`.
- [x] 3.9 `apps/web`: correct the header subtitle, which still tells every candidate that each
      document is written for a single job.
- [x] 3.10 `apps/web`: extend `Resumes.spec.tsx` — the filter and the search term combine, a
      filtered view survives a reload, an unknown filter value lists everything, and a from-scratch
      document is findable by search.

## 4. Editor (apps/web)

- [x] 4.1 `apps/web`: make the editor's document title editable, writing through `renameRun` and
      falling back to the derived title when cleared.
- [x] 4.2 `apps/web`: assert the editor and the library agree on the title after a rename in
      either place.

## 5. Verification

- [x] 5.1 Run `pnpm nx run-many -t lint test --projects=core,api,web` and fix what falls out.
- [x] 5.2 Re-read `openspec/specs/resume-library/spec.md` against the built screen: every scenario
      in the delta has a test or a reason it does not.
- [x] 5.3 `openspec validate library-document-identity --strict`.
