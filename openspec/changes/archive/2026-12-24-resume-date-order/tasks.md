# resume-date-order — Tasks

## 1. The rule (libs/core)

- [x] 1.1 `libs/core`: `resume-dates.ts` — `dateOrder` reads `YYYY-MM`, a bare `YYYY`, and
      `Present`, and returns `null` for anything it cannot compare.
- [x] 1.2 `libs/core`: `resumeDateIssues` reports a range that ends before it starts and an entry
      out of reverse-chronological order, per section, keyed by the path the document uses.
- [x] 1.3 `libs/core`: `dateIssuesByFieldFromValues` — the same check over the editor's live field
      values, since the editor holds no `ResumeObject` while it is being typed into.
- [x] 1.4 `libs/core`: `DATE_ISSUE_MESSAGE`, so the sentence lives beside the rule rather than in a
      component.
- [x] 1.5 `libs/core`: 16 tests — each date form, an unreadable date left alone, `Present` as the
      most recent point, ordering by start rather than end, one unreadable row not cascading, the
      two sections judged independently.

## 2. The marking (libs/resume-templates)

- [x] 2.1 `libs/resume-templates`: a date-issues context keyed by PATH, computed once per revision
      from the field registry's live values.
- [x] 2.2 `libs/resume-templates`: `EditableText` asks by its own path — so no template is edited
      and a template added later is covered without being told.
- [x] 2.3 `libs/resume-templates`: `data-issue` and `title` as ATTRIBUTES, never a text node, for
      the reason `data-placeholder` is: a message painted into the document prints into the PDF.
- [x] 2.4 `libs/resume-templates`: `--tpl-warn`, fixed rather than following `--color-warning` —
      this is drawn on the paper, which is white in both themes.

## 3. The editor (apps/web)

- [x] 3.1 `apps/web`: mount the provider inside `FieldRegistryProvider`, which is what keeps the
      marking out of the preview and out of the export.
- [x] 3.2 `apps/web`: 4 tests — an inverted range is marked and says why, the LATER of two
      out-of-order entries is the one marked, a correct resume is unmarked, and the read-only
      document carries no marker and no message.

## 4. Found on review

- [x] 4.1 `libs/resume-templates`: colour literals removed. `collections.spec` asserts
      `template-node.css` states no colour of its own, and the fallbacks in `var(--tpl-warn, #…)`
      broke it — the token is defined, so the fallback bought nothing and cost the guarantee.
- [x] 4.2 `libs/resume-templates`: the note carries the same `:not(:has(.tpl-input:focus))` guard
      every hover-revealed control in that file carries. A note drawn over the document while the
      candidate is typing is chrome covering the words they are looking at. The MARK stays; only
      the explanation waits, and `aria-description` reaches it without a pointer either way.

- [x] 4.3 `libs/resume-templates`: the marker was INVISIBLE and therefore absent. A wavy underline
      at `from-font` thickness on the ~12.8px a date is set in is a hairline you can only find by
      zooming — reported twice as "still not showing", and correctly. A tint carries it at a glance
      and the rule is 1.5px; the tint is drawn wider than the word with a compensating negative
      margin, so a marked date cannot nudge the line it sits on. "Friendly rather than alarming" is
      not "invisible".

- [x] 4.4 `libs/core` + `libs/resume-templates`: judge the order the document is DRAWN in, not the
      order its paths are numbered in. A path follows the JOB — a reordered resume renders
      `experience.2` in first place and its fields keep saying `experience.2.*` — so the index says
      where an entry STARTED and the check is a claim about where it is NOW. The index walk
      therefore said nothing about a document the candidate had just dragged into the wrong order,
      which is precisely the case the feature exists for. The provider now derives the order from
      the same `collectionOrder` the document lays itself out with.
- [x] 4.5 tests: five in `libs/core` over drawn order (including a correct document whose indices
      are out of order, which the old walk would have reported as wrong), and one in `apps/web`
      rendering a genuinely reordered editor end to end.

## 5. Close-out

- [x] 5.1 `pnpm nx format:check`, then `lint typecheck test build` — all green.
- [x] 5.2 `openspec validate resume-date-order --strict` — passes.
