# preview-job-posting — Design

## Modal, not a page — and addressable anyway

The action is reference. The candidate is reading a résumé and wants to check what it was written
against; then they go back to reading the résumé. A route would unmount `TemplateDocument`, refetch
the run on return, and drop them at the top of a document they were halfway down. A modal leaves
the page mounted underneath and costs nothing to close.

The one thing a page genuinely buys — a URL — is bought without it. The dialog's open state is a
search param on the preview's own address (`/resumes/:id?job`), read and written through
`useSearchParams`. Back closes it, a reload re-opens it, and the address can be shared with someone
who owns the run. Other params are preserved on both transitions, so opening the posting can never
discard state something else put in the URL.

`?job` is a **valueless** param rather than `?job=1`: it has one state worth expressing, and a
value invites a second one that nothing reads.

## Why a separate endpoint

`GET /runs/:id` is fetched by the preview, the editor, and the interview. A posting is free text
with no length bound below the intake limit, and the overwhelming majority of those fetches would
carry it and discard it. `GET /runs/:id/job` is fetched when the dialog opens, which is exactly
when the bytes are wanted.

It also keeps the PII argument simple. `RunView` is the shape three screens parse; adding a large
free-text field to it means every future consumer inherits the field and the obligation. A separate
response is a separate decision each caller has to make.

The run is fetched once per dialog open and held for the life of the page — the posting cannot
change, because nothing in the product edits it.

## One rule for "is this requirement evidenced"

`requirementCoverage` already decides this, and then discards the per-requirement answer:

- `strong` evidence in the original résumé → evidenced;
- otherwise, the candidate answered (non-empty) **and** the writer did not report it in
  `still_missing` → evidenced;
- otherwise → a gap.

That is extracted as `requirementOutcomes`, returning one outcome per entry in the gap report's
matches, and `requirementCoverage` becomes a count over its result. The extraction is behaviour-
preserving by construction: the iteration order, the `reportedMissing` loose match, and the
`total = matches.length` denominator are unchanged, so the existing `match-score.spec.ts` is the
regression test for it.

**Before the writer has run there is no `still_missing`**, so "answered and not reported missing"
would mark an answered gap as evidenced on the strength of the question having been answered. The
derivation therefore takes the tailored result explicitly: with no result, only `strong` is
evidenced and every weak requirement is a gap. That is the honest reading of a run that has not yet
produced anything, and it is what makes the dialog safe to offer during `awaiting_answers`.

Outcomes are built from the **gap report's matches**, joined to the job spec by requirement id —
not from the spec's requirements. The schema says there is one match per requirement, but the
denominator that is already on screen is `matches.length`, and two lists that are supposed to agree
must not be indexed from different ends. A match whose requirement is missing from the spec keeps
its outcome and simply has no keywords to mark.

## Rendering the posting

Two pure functions in `libs/core`, both fully testable without a DOM.

**Blocks.** Postings arrive hard-wrapped from job boards, so rendering the raw text with preserved
line breaks produces a ragged column. The text is split on blank lines; within a block, lines that
start with a bullet marker (`-`, `*`, `•`, `·`, `–`, `—`, or `1.`) become list items and the rest
are re-flowed into a paragraph. A line ending in `:` that is short enough to be a label becomes its
own block, which is what keeps `Requirements:` off the front of the paragraph beneath it when the
author left no blank line. A heading with no colon and no blank line after it merges into the
paragraph below — accepted, and the reason the rule is a colon rather than a guess at title case:
prose lines do not end in colons, so this rule cannot mangle a sentence.

**Marks.** Every requirement's keywords become one alternation, **longest first**, so `React
Native` wins over `React` at the same position. Matching is case-insensitive, and each hit is
boundary-checked by inspecting the characters either side — a match is kept only when neither
neighbour is a letter or a digit. That is done by hand rather than with `\b` because the keywords
that matter most are the ones `\b` gets wrong: `C++`, `.NET`, `Node.js`, `CI/CD`. Overlapping hits
are resolved by taking the earliest, then skipping past it.

A keyword can belong to more than one requirement. The span carries every owning requirement's id,
and its status is a **gap if any owner is a gap** — the unmet requirement is the one worth seeing,
and biasing a reading aid toward the thing the candidate can act on is the right bias.

Nothing counts the marks. A missed match costs a highlight and changes no number on the page; the
coverage figure beside the score keeps its own, requirement-based denominator. This is the position
`SavedResume` already took when it refused to print `n / 8` keywords, and it is why keyword
matching is admissible here at all.

## Fitting on the screen

The dialog gets a third size, `reading`, distinct from `wide` (which is sized for a textarea, not
for prose). Three things together are what "no horizontal scroll" actually requires:

- the panel is `max-width: 46rem` and `max-height: 85vh`, with the **body** scrolling vertically
  rather than the panel growing past the viewport;
- the body is `overflow-x: hidden` and the posting text sets `overflow-wrap: anywhere`, so a pasted
  URL or a 50-character token wraps instead of widening the panel;
- the scrim's existing padding is the mobile gutter, and at `100%` width below 46rem the panel
  simply fills it.

The prose measure is capped so a full-width panel does not produce 110-character lines.

## The header

The posting control is an **icon-only** button (`target`, the glyph already used for the target job
in the interview aside and the library card) with an accessible name and a native tooltip, placed
first in the actions group: reference before action. `Export` follows. `Edit resume` **keeps its
label** — it is the primary action, and a header that saves space by unlabelling the thing people
came to press has optimised the wrong thing.

The actions group currently renders only for a run with a result. It is restructured so the posting
control appears whenever the run has a posting, which is what puts it in front of a candidate whose
interview is still waiting.
