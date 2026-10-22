# resume-preview-redesign — design

## Context

`SavedResume.tsx` today renders a `section__head` with an `<h1>`, an inline
"Edit" link, the document, and `MatchScoreCard`. Everything around it —
sidebar, editor, pricing — has been reskinned into rounded, lifted cards; this
page has not.

What the run already carries, and what the page does with it:

| Field                               | Exists | Shown today                         |
| ----------------------------------- | ------ | ----------------------------------- |
| `match_score` / `match_score_after` | yes    | yes, via `MatchScoreCard`           |
| `result.changes[]`                  | yes    | yes — in an aside that scrolls away |
| `result.still_missing[]`            | yes    | yes — as a list, never as a figure  |
| `job.title` / `job.company`         | yes    | **no**                              |
| `status`                            | yes    | partially                           |
| keyword coverage count              | **no** | —                                   |

The last row is the whole of D3.

Inherited constraints:

- `resume-library` requires the listing stay summary-only and the page fetch one
  run — this change reads more of that one payload, never a second request.
- `tailored-match-score` (#27) requires one shared score card, never a per-page
  copy, and requires a labelled fallback when there is no after-score.
- Templates take no design tokens; the resume inside the frame is not restyled.

## Goals / Non-Goals

**Goals:**

- The page reads as a considered surface, matching the reskin around it.
- The evidence the writer produced is visible beside the score it produced.
- The side column never moves while the document is read.
- Every panel degrades to an honest absent state.

**Non-Goals:**

- Computing any figure from the resume's text, on the page or anywhere else.
  Requirement coverage is derived from the audit the run already stored, by the
  rule the score already uses (D3).
- Changing the score, its source, or the shared card's fallback.
- Restyling the resume.
- Touching the live review step.

## Decisions

### D1. The header is a card, and it says what the document is _for_

**Decision.** A header card carrying the title, a status pill, a subtitle of
**role · company · last updated**, and the two actions.

**Why.** The page currently says "Tailored resume" and nothing else. A candidate
with eleven resumes cannot tell which posting this one was built against, which
is the single most useful fact about it. `job.title` and `job.company` are on the
run and go unused.

Grouping Export and Edit into that card is the same move the editor's panel
made: actions belong with the thing that identifies what they act on, not loose
above a document.

### D2. Improvements are the receipts, and they belong beside the score

**Decision.** A second panel in the side column, under the score, listing
`result.changes[]`.

**Why.** The score says the resume improved. The changes say _how_, in the
writer's own words, each tied to a requirement. The page already shows them —
in an aside that scrolls away with the document, so on the second page of a
resume the account of what was done to it is simply gone. Pinning it is the
change; the content was already right.

**Framing matters.** These are the writer's account of its own work, not an
audited claim. The panel is titled for what changed rather than asserting each
change helped, and the spec says so — otherwise the page is making a quality
claim it cannot support.

**Why in the column and not under the document.** It is commentary _about_ the
document, read alongside it. Below the resume it would be found only by someone
who scrolled past the thing they came for.

### D3. No keyword-coverage figure — a different count, honestly derived

**Decision (revised).** The canvas's `KEYWORDS 28 / 34` tile is not implemented
**as keywords**. The first tile shows **requirements evidenced over requirements
total**, derived on read from the gap audit the run already stored; the second
stays **gaps left** (`still_missing.length`). A run carrying no audit falls back
to **changes made** (`changes.length`).

The revision came from the reference being re-shown: the shape of that tile is
wanted, and there is an honest number for it. What stays refused is the label.

**Why not keywords — the decisive reason.** `job.keywords` is capped at eight
(`MAX_SUMMARY_KEYWORDS`) before it ever reaches a client, and the cap is a
display decision, not a count of the posting. `n / 8` would therefore print a
denominator meaning "how many keywords we show you" in a place where every
reader would take it as "how many the posting has". The count the tile asks for
is not merely underived — it is **unobtainable from what the client is sent**.

**And the original reason still holds.** Deriving coverage by matching keyword
text against the resume is a bad test wearing a precise number: "Go" matches
"Google", "React" in a skills list counts the same as "React" in three years of
experience, and a keyword the writer deliberately left out because the candidate
confirmed no experience would read as a failure rather than as the product
working correctly.

**Why requirements are the honest denominator.** `gap_analyst` scores exactly one
match per requirement, and `scoreAfterTailoring` already decides which weak ones
the interview closed. Counting them is that same rule read as a count instead of
a percentage — which is the point: a count that could disagree with the score
beside it would make both unreadable. It is `requirementCoverage` in `libs/core`,
called by the same `derive*` path as the score, so a run finished before this
existed carries it with no migration and no backfill, and nothing on the page
computes anything from the resume's text.

`tailoring-ux` and `billing-plans` both already forbid presenting what the
product does not do. A fabricated denominator on the page whose subject is
honesty is the worst available place to break that.

**Alternatives considered.**

- **Compute keyword coverage properly.** A real keyword measure is a scoring
  problem, needs grounding rules, and is arguably a model call. That is a
  feature, not a tile — and it is not this change. Requirement coverage needed
  none of that, because the audit had already done the scoring.
- **Show `job.keywords.length` alone.** Rejected: a count of what the posting
  asked for, presented on the tailored resume's score panel, reads as a count of
  what was achieved.
- **Drop the tiles.** Rejected: `still_missing` is genuinely valuable and
  currently invisible — it is the product declining to fabricate, which is the
  thing worth showing.

### D4. `SidePanel` gains a column arrangement rather than a second component

**Decision.** The existing `SidePanel` is one vertically-centred panel. It gains
a **stacked, full-height column** arrangement: pinned top and bottom, holding
panels in sequence, where one may take the remaining height and scroll inside.

**Why.** The editor needed one panel; this page needs two in one column. A
second component would be two implementations of "floating chrome docked to an
edge", disagreeing about radius and gutter within a release — the thing
`billing-components-lib` was written to stop happening with plan cards.

**Consequence.** The generic guarantee widens: the _column_ never moves and each
panel's contents stay reachable, rather than a single panel doing both.

### D5. The document is framed, not restyled

**Decision.** The resume sits in a panel — a page on a ground — matching the
editor's canvas.

**Why.** The two screens show the same document; presenting it two ways makes
the editor look like a different product from the preview. The frame is chrome
and takes tokens; the resume is a template and takes none. That boundary is an
architectural rule and this change does not touch it.

## Risks / Trade-offs

- **Model-authored text presented as fact** → D2 frames the panel as what
  changed rather than as verified improvement, and the spec wording carries it.
- **Runs with none of this data** → every panel specifies an absent state that
  is not an error; #27's labelled score fallback is explicitly preserved.
- **A fixed column covering the document** → the reservation is a requirement,
  not an implementation detail. The editor's panel already shipped this bug once.
- **Two panels in one column on a short viewport** → the score panel is fixed
  height and the improvements panel takes the remainder and scrolls; the reverse
  would put a scrollbar on a four-line card and push the list off screen.
- **Scope creep toward a real keyword measure.** D3 declines it deliberately,
  and the pressure to add it back comes from the canvas showing it — which has
  now happened once. The tile it wanted is filled by a number the product can
  stand behind; the keyword label stays refused, and a test asserts no keyword
  figure appears whatever the run carries.
- **Three new fields on the run view.** `updated_at`, the posting summary on a
  finished run, and two coverage integers. None is personal data: a timestamp,
  the POSTING's role and company, and two counts. The response still carries no
  resume text and no interview answers, and a test asserts it.

## Open Questions

- ~~**Is "updated" the right timestamp?**~~ **Settled.** The stored `RunRecord`
  has always carried `updated_at` and the view simply never projected it. It is
  projected now and shown as elapsed time ("updated 4 minutes ago"), because the
  question a candidate holding eleven resumes is asking is which one is current,
  and a date makes them do the subtraction. A run with no timestamp shows no
  phrase at all.
- **Should the status pill appear for a finished run at all?** The canvas shows
  `GENERATED` permanently. For a run that produced a resume, the resume's
  presence says so — the pill may be worth showing only for states that are not
  "finished", where it carries real information.
