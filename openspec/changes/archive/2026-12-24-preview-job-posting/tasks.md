# preview-job-posting — Tasks

## 1. Domain — outcomes (libs/core)

- [x] 1.1 `libs/core`: extract `requirementOutcomes` in `match-score.ts` — one outcome per entry in
      `gapReport.matches`, joined to the job spec by requirement id, carrying the requirement's
      priority and keywords and whether the tailored resume evidences it. Take the tailored result
      explicitly so a run with no result credits only `strong` evidence.
- [x] 1.2 `libs/core`: re-express `requirementCoverage` as a count over `requirementOutcomes`,
      leaving `total = matches.length` and the `reportedMissing` loose match exactly as they are.
      `match-score.spec.ts` is the regression test — it must pass unchanged.
- [x] 1.3 `libs/core`: add `deriveRequirementOutcomes(record)` to `run-summary.ts` beside
      `deriveRequirementCoverage`, handling the no-result case.
- [x] 1.4 `libs/core`: unit-test outcomes — strong evidenced, weak answered and grounded evidenced,
      weak answered but still reported missing a gap, weak unanswered a gap, no result crediting
      only strong, and the count agreeing with `requirementCoverage` on the same input.

## 2. Domain — the posting as prose (libs/core)

- [x] 2.1 `libs/core`: new framework-free `job-posting.ts` with `postingBlocks(text)` — split on
      blank lines, bullet markers (`-`, `*`, `•`, `·`, `–`, `—`, `1.`) into list items, remaining
      lines re-flowed into a paragraph, a short line ending in `:` promoted to its own block.
- [x] 2.2 `libs/core`: `markKeywords(text, outcomes)` in the same module — one alternation built
      longest-keyword-first, case-insensitive, each hit boundary-checked by inspecting the adjacent
      characters (never `\b`, which breaks on `C++`, `.NET`, `Node.js`, `CI/CD`), overlaps resolved
      earliest-first, a span carrying every owning requirement id and a gap status if any owner is a
      gap.
- [x] 2.3 `libs/core`: compose the two as `annotatePosting(text, outcomes)` returning blocks of
      marked spans, so the client renders a data structure rather than parsing text itself.
- [x] 2.4 `libs/core`: unit-test both — hard-wrapped prose re-flows, `Requirements:` stays off the
      paragraph below it, bullets of each marker shape become items, `Go` does not match `Google`,
      `C++`/`.NET`/`Node.js` do match, `React Native` beats `React`, a keyword owned by two
      requirements takes the gap status, and a keyword absent from the text yields no span.
- [x] 2.5 `libs/core`: add `RequirementOutcomeSchema` and `RunJobViewSchema` to `runs-contract.ts`,
      documented as a projection of the stored posting — never a model-output shape, never added to
      a prompt.

## 3. API (apps/api)

- [x] 3.1 `apps/api`: add `GET /runs/:id/job` to `routes/runs.ts` — owner-scoped through the
      existing `RunStore.get`, 404 for a run owned by someone else, 404 for a run with no
      `job_text`, response built from `job_text`, `job_spec` and `deriveRequirementOutcomes`.
- [x] 3.2 `apps/api`: assert in `routes/runs.spec.ts` — an owner reads their posting; a non-owner is
      refused indistinguishably from a missing run; a scratch run has no posting; the route is
      unmetered and calls no model; the response carries no resume text or answers.
- [x] 3.3 `apps/api`: assert in `routes/runs.spec.ts` that the evidenced count in the outcomes
      equals `requirements_evidenced` from `GET /runs/:id` for the same run.
- [x] 3.4 `apps/api`: extend `trace-shape.spec.ts` so the posting read records the run id and
      outcome and no posting text, requirement text, or keyword.

## 4. Design system (apps/web)

- [x] 4.1 `apps/web`: add `size="reading"` to `Dialog` — `max-width: 46rem`, `max-height: 85vh`,
      body scrolling vertically, `overflow-x: hidden`, with a comment recording why `wide` (sized
      for a textarea) is not it.
- [x] 4.2 `apps/web`: add an icon-only button modifier to `primitives.css` — square, equal padding,
      the same focus ring — for a control whose accessible name is its `aria-label`.
- [x] 4.3 `apps/web`: styles for the marked posting — paragraph/list rhythm, capped measure,
      `overflow-wrap: anywhere`, and the two mark tones, each carrying a non-colour cue, in both
      themes.

## 5. The posting dialog (apps/web)

- [x] 5.1 `apps/web`: add `getRunJob` to `ResumeClient` in `api.ts`.
- [x] 5.2 `apps/web`: new `JobPostingDialog` — fetches on open, renders the annotated blocks, shows
      a loading state and a failure state, and carries the legend explaining the two marks.
- [x] 5.3 `apps/web`: hold the open state in the URL from `SavedResume` via `useSearchParams`
      (`?job`), preserving other params on open and on close.
- [x] 5.4 `apps/web`: add the icon-only posting control to `PreviewHeader`, rendered whenever the
      run has a posting — restructure the actions group so it is not gated on `run.result` — placed
      before Export, with `Edit resume` keeping its label.
- [x] 5.5 `apps/web`: extend `SavedResume.spec.tsx` — the control is present for a tailored run and
      for one awaiting answers, absent for a scratch document; `?job` opens the dialog on mount; the
      posting is not fetched until it is opened; a failed load is reported; an evidenced keyword and
      a gap keyword are marked differently; other query params survive open and close.

## 6. Found on review

- [x] 6.1 `apps/web`: the mark's horizontal padding was reading as a space that is not in the
      posting — `Terraform, or` rendered as `Terraform , or`, `(AWS preferred)` as
      `( AWS preferred)`. A negative inline margin gives back exactly what the padding takes, so
      the tint is drawn wider than the word without moving the text around it. On a view whose
      whole claim is that it shows the original, a highlight must not appear to edit it.
- [x] 6.2 `apps/web`: the dialog had **no visible way out**. `Dialog` closes on ESC and on the
      scrim and every other caller supplies its own buttons, so a footerless one offers no control
      at all — survivable for a confirmation read in a glance, not for a document somebody scrolls
      past the scrim. A `Close` button in the footer.
- [x] 6.3 `apps/api`: the dev fixture carried `job_text: 'Seeded job posting — …'` and no job spec
      or gap report, so the new control was unreachable in dev and the block parsing was exercised
      by nothing. `demo-fixture.ts` now seeds a realistically shaped posting — hard-wrapped prose,
      labelled sections with no blank line under them, mixed bullet markers — with an audit that is
      deliberately mixed, so both marks and a below-full coverage count are visible locally.

## 7. Found on the first real posting

- [x] 7.1 `apps/web`: `target` is wrong as an icon at 16px — three concentric circles whose
      innermost one closes into a dot, so the glyph reads as a dark blob. It also already means
      "the role this run targets" where it labels text. A `work` briefcase glyph joins the set.
- [x] 7.2 `libs/core`: the colon-only heading rule failed on a real posting, which used no colons
      at all: `Key Responsibilities` and `Core Requirements` were re-flowed into the prose around
      them, one paragraph ending "...Google Cloud services Core Requirements". A second rule reads
      a SHORT, comma-free, terminally-unpunctuated, title-cased line as a heading — each clause
      carrying a named false positive (a tech-stack line, a hard-wrapped sentence, a long one).
- [x] 7.3 `apps/web`: the legend is PINNED. A key that scrolls away is available exactly while the
      reader does not yet need it.
- [x] 7.4 `apps/web`: legend copy set in the mark it describes rather than labelling a swatch —
      "Your resume shows this" / "Not in your resume yet". The first version named the treatment
      twice and used "evidences", which is the audit's word rather than the candidate's.
- [x] 7.5 `apps/web`: reading rhythm — 1.7 line-height, a heading carrying more space above than
      below, `box-decoration-break: clone` so a wrapped mark keeps its corners, and the interface
      family stated rather than inherited.

- [x] 7.6 `apps/web`: the posting button had a class with **no declarations**, so it fell through
      to bare `.ui-btn` — a transparent border over no background — and rendered as a dark shape
      beside Export's tinted one. `.preview__export` and `.preview__job` now read ONE rule rather
      than matching copies. The earlier visual check missed it because the harness styled the
      buttons with `ui-btn--secondary` instead of importing `saved-resume.css`, which is where the
      header's buttons actually get their fill.

## 8. The library card's menu

- [x] 8.1 `apps/web`: add a `Job posting` item to `DocumentCardMenu`, as a LINK to
      `/resumes/:id?job` rather than a second dialog on the library — the view exists, its open
      state is already addressable, and a copy would be a second place fetching and rendering a
      posting. Absent for `origin: 'scratch'`, offered for every other document.
- [x] 8.2 `apps/web`: align the preview's own gate from `run.job` to `origin`. `run.job` needs the
      posting to have been ANALYZED, so a run in `analyzing` hid the one thing it had to show — and
      with the card linking to `?job` for any tailored run, the two surfaces would have disagreed
      about whether a posting existed. `origin` is derived server-side from the same field the
      posting endpoint 404s on, so they now agree by construction.
- [x] 8.3 `apps/web`: extend `DocumentCard.spec.tsx` and `SavedResume.spec.tsx` — the item's
      address, the awaiting-answers case, the scratch case, an absent origin reading as tailored,
      and the preview offering the posting before it is analyzed.

## 9. Close-out

- [x] 9.1 `pnpm nx run-many -t lint test build` for `core`, `api`, `web` — green.
- [x] 9.2 `openspec validate preview-job-posting --strict` — passes.
