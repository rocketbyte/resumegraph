## 1. The contract (libs/core)

- [x] 1.1 `libs/core` — add `template_id: TemplateIdSchema.optional()` to `RunSummarySchema`
      (`runs-contract.ts`), with a comment stating the test it passes: a four-value enum
      describing presentation, not the candidate, so the listing's PII stance is unchanged
      (`design.md` D1).
- [x] 1.2 `libs/core` — project it in `toRunSummary` (`run-summary.ts`) from
      `record.presentation?.template_id`. One line; every `RunStore` adapter inherits it, so no
      adapter grows logic of its own.
- [x] 1.3 `libs/core` — extend the `toRunSummary` tests: a record with a presentation carries the
      id; one without omits it; neither carries resume text. The last assertion is the one that
      must not be dropped — it is the requirement, not a nicety.

## 2. The API answers with it (apps/api)

- [x] 2.1 `apps/api` — confirm `GET /runs` needs no change beyond the projection (it returns
      whatever `listByOwner` produces). If any adapter builds a summary by hand instead of calling
      `toRunSummary`, route it through the helper rather than adding the field twice.
- [x] 2.2 `apps/api` — a test that a listed run with a presentation carries `template_id`, and that
      the listing response still contains no resume text or answers.

## 3. The card draws the template (apps/web)

- [x] 3.1 `apps/web` — `DocumentCard` renders `TEMPLATE_THUMBS[run.template_id ??
      DEFAULT_TEMPLATE_ID]` in place of the four `doc-card__preview-line` bars. Import
      `TEMPLATE_THUMBS` only — never `registry.ts`, which would pull Craft.js into the library
      screen (D2).
- [x] 3.2 `apps/web` — the score badge stays on top of the miniature, positioned against the
      preview frame rather than the removed bars.
- [x] 3.3 `apps/web` — delete `.doc-card__preview-rule` / `.doc-card__preview-line` and the
      comment that called the block a stand-in for the render service. A stand-in left beside the
      real thing is the next person's ambiguity.
- [x] 3.4 `apps/web` — a test per branch: a run with a template renders that template's miniature;
      a run without one renders the default's, not an empty frame (D3).

## 4. Smaller cards (apps/web)

- [x] 4.1 `apps/web` — `.doc-card__preview` takes the page's `8.5 / 11` rather than `3 / 4`, and
      loses the padding and centred flex column the bars needed (D4).
- [x] 4.2 `apps/web` — narrow the `.resume-list` grid's minimum track so more cards fit a row, and
      drop the title/meta one type step and the paddings one space step.
- [x] 4.3 `apps/web` — leave the score badge, the status pill and the action button at their
      current sizes. A library that is easier to scan and harder to click is not an improvement
      (D4).
- [ ] 4.4 `apps/web` — check the two-line role (`Senior AI-Assisted Software Engineer –
      Backend-Heavy`) still fits the narrower card without the foot row moving, since the cards
      share a row height.

## 5. Close it out

- [x] 5.1 `nx run-many -t test lint build -p core api web` green.
- [ ] 5.2 Dark mode: the miniature is paper-coloured in both themes by design (D5) — confirm the
      card's frame still separates a white page from the dark card.
- [x] 5.3 `openspec validate library-template-previews --strict`.
