## 1. The side column becomes a column

- [x] 1.1 `SidePanel` gains a **stacked, full-height column** arrangement beside the existing
      vertically-centred one: pinned top and bottom, holding panels in sequence
      (`design.md` D4). One component, not two — two implementations of "floating chrome docked to
      an edge" disagree about radius and gutter inside a release.
- [x] 1.2 In that arrangement, one panel may take the remaining height and scroll **inside itself**.
      The column never moves; only that panel's contents do.
- [x] 1.3 The score panel is **fixed height** and the improvements panel takes the remainder. The
      reverse puts a scrollbar on a four-line card and pushes the list off screen
      (`design.md`, Risks).
- [x] 1.4 The column reserves its width via `--side-panel-w`, as the editor's panel already does.
      A fixed column nothing accounts for covers the document — this shipped once already.
- [x] 1.5 Below the side-by-side breakpoint the column joins the flow. A pinned column on a phone
      covers the thing it is commentary about.

## 2. The header card

- [x] 2.1 `SavedResume.tsx` — a header card carrying the résumé's name, the run's status, and the
      target **role and company** from `job`. Those two fields are on the run today and unused, and
      they are the most useful fact about a résumé for someone holding eleven of them.
- [x] 2.2 Export and the editor entry move **into** that card. `resume-library` still requires the
      editor entry to be absent — not disabled — for a run that produced no résumé. Export is the
      editor's own `DownloadMenu` given a visible label, not a second export: one format list, one
      file-naming rule, one entitlement message. Gated on `template_export` and falling CLOSED, so a
      failed usage read cannot unlock a paid format.
- [x] 2.3 Omit role and company when the run carries neither. No placeholder, no empty field.
- [x] 2.4 **Settled and shown.** The stored `RunRecord` has always carried `updated_at`; the view
      simply never projected it. It does now, rendered as elapsed time ("updated 4 minutes ago") —
      the question is which résumé is current, and a date makes the reader do the subtraction. A run
      without one shows no phrase rather than an unparsed value.

## 3. The document, framed

- [x] 3.1 The résumé sits on a framed surface, matching the editor's canvas — one document should
      not look like two objects across two screens.
- [x] 3.2 **The résumé itself is not restyled.** The frame is chrome and takes tokens; the document
      is a template and takes none. That boundary is an architectural rule.

## 4. Score and improvements

- [~] 4.1 `MatchScoreCard` is placed in the canvas's gradient panel and given its stat tiles. Its
      internals are now partly restyled — the caption moved below the ring row, and the moved-to
      figure is green rather than the product accent (4.96:1 on the card's gradient), because that
      row's only job is to say the number went up. Its ring and its fallback are untouched, so the
      live review it is shared with keeps working. Its **inputs and its fallback are untouched**:
      #27 requires the labelled before-score fallback when there is no after-score, and requires
      this stay one shared component rather than a per-page copy.
- [x] 4.2 The existing **Key improvements** panel moves into the pinned column, restyled. It already
      renders `result.changes[]`; what changes is that it stops scrolling away with the document.
- [x] 4.3 Title and frame it as **what changed**, never as verified improvement (`design.md` D2).
      It is the writer's account of its own work; the page must not upgrade that into a quality
      claim it cannot support.
- [x] 4.4 A **gaps-left** figure from `result.still_missing.length`. The page lists these today
      ("Still not evidenced"); this adds the count beside the score. This is the product declining to invent, which
      is the thing most worth showing on this page.
- [x] 4.5 **The canvas's `KEYWORDS 28 / 34` tile keeps its shape and loses its label** (`design.md`
      D3, revised). Not keywords: `job.keywords` is capped at eight before it reaches a client, so
      `n / 8` would print a denominator meaning "how many we show you" — and matching keyword text
      to derive one gives "Go" matching "Google". The tile shows **requirements evidenced / total**
      instead, derived on read by `requirementCoverage` from the audit the run already stored, which
      is the same rule `scoreAfterTailoring` uses so the count and the score cannot disagree. Second
      tile stays **gaps left**; a run with no audit falls back to **changes made**.
- [x] 4.6 Absent states: a run with no changes, no still-missing, or no after-score omits that
      presentation rather than rendering an empty panel, a zero, or an error. Runs predating these
      fields are the common case here, not the edge case.

## 5. Tests

- [x] 5.1 The page names the role and company when the run carries them, and omits both when it
      does not — no placeholder.
- [x] 5.2 Export and the editor entry are in the header card; the editor entry is absent for a run
      that produced no résumé.
- [x] 5.3 Recorded changes are presented; a run with none renders no empty panel.
- [x] 5.4 The still-missing count is presented; absent when the run records none.
- [x] 5.5 **No keyword figure appears anywhere on the page**, asserted with a run that carries both
      keywords AND coverage — the assertion that keeps 4.5 from being quietly reversed by the next
      person holding the canvas. Plus: the coverage tile reads `evidenced / total`, and a run with
      no audit falls back to the change count rather than showing half a figure.
- [x] 5.8 The API projects the posting on a FINISHED run (it used to send it only alongside a
      waiting interview, so this page could never name the job), the last-changed time, and coverage
      — absent for a run that produced nothing — and the response still carries no résumé text or
      answers.
- [x] 5.9 `requirementCoverage` in `libs/core`: the denominator is the audit's own, an unanswered or
      blank-answered requirement does not count, one the writer reported still missing does not
      count, and full coverage agrees with a 100 score.
- [x] 5.6 #27's fallback still holds: no after-score renders the before-score, labelled as the
      original's, and never an unlabelled number.
- [~] 5.7 NOT asserted — layout, and this app does not unit-test CSS. **Verify in a browser.**
      Original note: the column's contents stay reachable when taller than the screen. Position under scroll is
      layout — this app does not unit-test CSS (`stylesheets.spec.ts` says why) — so **verify that
      in a browser**, not in jsdom.

## 6. Close-out

- [x] 6.1 `openspec validate resume-preview-redesign --strict` passes.
- [x] 6.2 `pnpm nx run-many -t lint test typecheck -p web` passes. Run it with `--skip-nx-cache`:
      a cached result has already hidden a real failure on this codebase.
- [x] 6.3 No new token, no new dependency, no new endpoint, and no second copy of the score card.
- [x] 6.4 Confirm nothing added here reaches a span or a log — the changes list and the résumé are
      personal data, and this page now displays more of both.
- [ ] 6.5 **Needs a person.** Open a real finished run beside the canvas. Does the improvements
      panel read as evidence or as filler? And is the gaps-left count reassuring — the product
      admitting what it could not do — or does it read as a failure report on the candidate?

## Notes

- **The proposal's premise was wrong and was corrected before implementing.** It claimed the page
  rendered neither `changes` nor `still_missing`; it rendered both, in an aside that scrolled away
  with the document. The real change is that they are pinned, summarised as figures, and framed as
  the writer's account rather than as verified improvement.
- **Verification.** 448 web / 323 core / 228 api tests, lint and typecheck, all with
  `--skip-nx-cache`. `api:typecheck` fails on `payments/apply.spec.ts` — pre-existing, from the
  in-flight billing work, unrelated to this change. The layout itself is unverified in a browser —
  see 5.7 and 6.5.
- **The page could never show its provenance in production.** Task 2.1 said role and company were
  "on the run today and unused". They were on the run only while an interview was WAITING: the API
  scoped `job` to `awaiting_answers`, so on a finished résumé — the only state this page renders —
  the line never appeared. Fixed in `runs-api` rather than worked around here.
- **Scrolling.** The shell's content card was `overflow: hidden` under a `100vh` shell, so nothing
  on any screen scrolled and page two of a résumé was unreachable. The card is the scrollport now;
  the editor keeps its own. That is a shell fix, not this change's, and it is what 5.7 was hiding
  behind.
- **`SidePanelColumn` / `SidePanelCard`** are new siblings of `SidePanel`, not replacements. The
  editor keeps using the centred single panel.
