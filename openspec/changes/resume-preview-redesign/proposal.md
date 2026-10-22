# resume-preview-redesign

## Why

The saved-resume page is where a candidate first sees what the product built
for them. It is the moment the value either lands or does not — and it is now
the least considered surface in the app.

Three things are wrong with it.

- **It is a bare heading on a reskinned app.** `billing-components-lib` and the
  editor work rounded and lifted every surface around this page; this one still
  opens with a plain `<h1>` and an inline link over an unframed document. It
  reads as the screen nobody got to.
- **The evidence is present but buried.** The page does render the writer's
  `changes[]` and its `still_missing[]` — as two undifferentiated panels in an
  aside that scrolls away with the document. Scroll to the second page of a
  resume and the account of what was done to it is gone; neither is summarised
  as a figure, so the score sits alone as the only number on the screen. The
  material is there and the presentation wastes it.
- **The document has no frame and the actions have no home.** Export and the
  way into the editor sit as loose links above the resume, so the one screen
  built for reading a document puts chrome in front of it without grouping it.

The reference canvas answers all three: a header card that names the document
and carries its actions, the document on its own ground, and a fixed right-hand
column carrying the score **and** the improvements that produced it.

## What Changes

- **A header card** naming the document, its status, and what it was tailored
  for — role, company, and when it last changed — with **Export** and **Edit
  resume** grouped as its actions rather than scattered above the page.

- **The document sits on its own framed ground**, as a page inside a panel,
  matching how the editor already presents the same resume.

- **A fixed right-hand column** carrying two stacked panels: the match score,
  and — new — **Key improvements**.

- **Key improvements moves into that column** and stops scrolling away with the
  document. It renders the same `result.changes` it renders today.

- **The two counts become figures on the score panel** — changes made, and
  requirements still unmet. `still_missing` is a list on the page today; as a
  count beside the score it becomes the honesty rule made visible: the product
  states what it could _not_ do next to the number saying how well it did.

- **The column never scrolls with the document**; the improvements list scrolls
  inside its own panel. `SidePanel` gains a **stacked, full-height column**
  arrangement — it is currently a single vertically-centred panel — so a screen
  needing two panels in one column does not build a second mechanism.

## Non-goals

- **No "keywords covered" figure.** See the Risk section: the canvas shows
  `KEYWORDS 28 / 34` and the product cannot honestly produce it.

- **No change to the score itself.** `before` and `after` come from the run
  exactly as `tailored-match-score` (#27) established, and `MatchScoreCard`
  stays the one component both this page and the live review render — a second
  copy is what #27 existed to remove.

- **No change to the resume's own typography.** The document is a template and
  takes no design tokens, by architectural rule. The panel around it is chrome
  and takes them.

- **No new model call.** Everything the new panels show is already in the run.
  This change reads data the page is already given.

- **No change to what the library list returns.** `resume-library` requires the
  listing stay summary-only; the improvements and gaps are fetched with the one
  run the owner opened, as they already are.

## Capabilities

### Modified Capabilities

- `resume-library`: the saved-resume page gains a defined shape — a header card
  carrying identity, status and actions; the document framed as a page; and a
  fixed side column presenting the score together with the changes that produced
  it and the gaps that remain. What the page must NOT do is unchanged: it still
  fetches one run, still offers the editor only for a run that produced a
  resume, and still agrees with the list about the score.

`tailoring-ux` is deliberately **not** modified. The live review step renders the
same `MatchScoreCard`, and this change alters where that card sits on one page
rather than what it says.

## Impact

**Code**

- `apps/web/src/routes/SavedResume.tsx` — the page: header card, framed
  document, side column.
- `apps/web/src/ui/SidePanel.tsx` / `side-panel.css` — a stacked full-height
  column arrangement beside the existing centred one.
- `apps/web/src/components/MatchScoreCard.tsx` — restyled to the canvas; its
  inputs and its fallback behaviour are untouched.
- **New** — the improvements panel, and the derivation of the counts.
- `libs/core/src/lib/match-score.ts` — `requirementCoverage`, the audit read as a
  count, sharing its rule with `scoreAfterTailoring`.
- `libs/core/src/lib/run-summary.ts` — `deriveRequirementCoverage`, the same
  derive-on-read path the post-tailoring score already uses.
- `apps/api/src/routes/runs.ts` — three additions to the `GET /runs/:id`
  projection (below).
- `apps/web/src/relativeTime.ts` — **new**; elapsed time, via
  `Intl.RelativeTimeFormat`.
- `apps/web/src/features/template/downloadResume.ts` — **new**; the .txt download
  lifted out of `EditResume` so both screens share one, rather than two copies of
  the file-naming rule.
- `apps/web/src/features/template/DownloadMenu.tsx` — an optional visible label,
  so the preview's Export reads as a word and the editor's stays an icon.

**Contracts and data**

- **`RunView` gains three projections**, all derived on read from what the record
  already holds — no stored shape, no migration, no backfill:
  - `updated_at`, which the record has always carried and the view never sent;
  - `requirements_total` / `requirements_evidenced`, absent together for a run
    with no tailored resume;
  - and `job` is now sent for **any** run whose posting was parsed. It used to be
    scoped to `awaiting_answers`, which meant this page — which only ever renders
    a finished run — could never name the posting it was tailored for. The
    original claim that role and company were "on the run today and unused" was
    wrong in exactly that way.
- `changes` and `still_missing` are unchanged: already on `TailoredResume`,
  already on `RunView.result`.

**Cost**

- **Zero LLM spend.** No model call is added; every figure shown is derived from
  data the run already stored.

**PII**

- The resume, the changes list and the still-missing list are all personal data
  and all already on this page's payload. This change **displays more of what is
  already fetched** and transmits nothing new. No count, score, or change text
  may reach a span or a log.

**Risk**

- **`KEYWORDS 28 / 34` cannot be produced honestly.** The canvas shows it; the
  run carries `job.keywords` but no coverage count, and nothing computes one.
  Deriving it by substring-matching keywords against the resume text would emit
  a precise-looking number built on a crude test — "Go" matching "Google", a
  keyword present in a heading counted as covered experience. `billing-plans`
  and `tailoring-ux` both already forbid advertising what the product does not
  do, and a fabricated denominator on the page that reports honesty would be the
  worst possible place to break that rule. **The tile is specified as a count
  the run genuinely produces instead** — see `design.md` D3.
- **"Key improvements" is model-authored text shown as fact.** `changes[]` is
  the writer's own account of what it did. It is the best evidence available and
  it is not independently verified, so the panel must frame it as what was
  changed, not as a guarantee that each change is an improvement.
- **The page can arrive with none of this.** A run saved before these fields
  existed, or one that ended early, has no changes, no still-missing, and
  possibly no after-score. Every panel needs an absent state that is not an
  error, and #27's existing fallback must survive.
- **A fixed column that nothing reserves covers the document.** The same failure
  the editor's panel already had; the reservation is specified rather than left
  to whoever implements it.
