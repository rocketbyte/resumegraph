# Design — editor-tabbed-rail

## Context

#47 made the rail the document's control column and stacked its controls as
sections. In use the column is long, the document sits low, and reaching a
control means scrolling a side panel while the thing it acts on sits beside it.

## Goals / Non-Goals

**Goals**

- Two tabs, and a rail short enough that nothing in it needs scrolling past.
- The control you want, without asking for it: the tab follows the selection.
- The document as the first substantial thing on the screen, and **still** —
  nothing the chrome does may move it.

**Non-Goals**

- New styling capability. The controls are the ones that exist.
- Rewriting the guarantees. They move; their words do not change.

## Decisions

### 1. Tabs, reversing #47 — and why the reversal is not a coin-flip

#47 rejected tabs for three reasons. Two of them were about **space** — the rail
had vertical room to spare, so paying a click for space was a bad trade — and
those were true of a rail holding a chooser and three controls. They are not true
of the rail that resulted: chooser, description, guarantees, type, note and line,
which is longer than a laptop viewport and puts the document below the fold.

The third reason was the real one: **a tab hides state, and a "this line" tab
would be blank most of the time.** That is answered by decision 2, not
out-argued. The mechanism that answers it did not exist when #47 chose.

So this is recorded as a reversal with a reason rather than a restatement. #47's
design doc argues against tabs and was right about the rail it was describing;
what changed is the rail.

_What this costs:_ the document's typeface and colour are no longer legible at
rest while the Templates tab is open — a property #47 explicitly bought. The
price is one click, and the auto-switch means the candidate rarely pays it.

### 2. The tab follows the selection, and only in that direction

The rule is deliberately asymmetric, because the failure mode of an interface
that moves by itself is worse than the inconvenience it removes:

- **Selecting an editable field switches to Design.** The candidate has just
  pointed at a thing and the controls for it are one panel away; making them
  find the tab is the interaction this change exists to remove.
- **Choosing to change template switches to Templates.** Same reason, other
  direction: it is reached from the tab bar, which is where they already are.
- **Deselecting does NOT switch back.** A candidate who clicks the page
  background has not asked for anything; moving the panel under them would be
  the interface twitching.
- **An explicit tab choice is never overridden by the same selection.** If the
  candidate has a line selected and deliberately opens Templates, the rail stays
  on Templates until they select something else. Otherwise the tab bar would be
  a control that does not work.

That last rule is what makes this safe, and it is the one a naive
`useEffect(() => setTab('design'), [selection])` gets wrong: the effect must fire
on a **change of selection**, not on the presence of one.

### 3. The badge is a fact from the catalog, never parsed prose

The badge says "1 column" or "2 columns". That is a renderer-bound claim — it is
true because `harvard.css` and `cobalt.css` say so — and the catalog already
carries a comment explaining why such facts live in `TEMPLATES` rather than in a
database: _"In a database the two can disagree, and the product's central claim
becomes a string somebody typed."_

The same argument forbids deriving it from `ats`. Those strings are English
written for a candidate — `'Single column — no sidebar, no text boxes'`,
`'Two columns, written in the order they are read — …'` — and a badge produced by
matching `/two columns/i` would be silently wrong the first time somebody
rewords a sentence. So `columns: 1 | 2` is its own field, and a test asserts it
**agrees with** the guarantee text rather than being extracted from it.

**Not the existing `badge` field.** `TemplateConfig.badge` is operator
configuration — "Popular", "New" — deliberately a business decision that changes
without code. This is the opposite kind of fact. Two things called badge would
be exactly the confusion `TEMPLATES`' own comment separates them to avoid; in the
UI the operator's badge and the structural one are drawn differently and the
structural one is not configurable.

### 4. The guarantees are reached from the badge

Replacing a labelled `<details>` with a popover is a downgrade in discoverability
unless the trigger says what it opens. So the badge is a real `<button>` whose
accessible name is the template and its column structure, and the popover is
titled with what it contains — _what a screener sees_ — rather than with jargon.

The list itself is unchanged, in wording and in order. This change moves where
the product's trust claim is read; it does not touch what it says.

_Alternative rejected._ Keeping the `<details>` panel inside the Templates tab
would have satisfied the letter of the existing requirement with no work, and it
is the thing the brief explicitly asked to remove: it is the rail's longest block
and it is read once per account.

### 5. The document is first, and the document does not move

Two requirements that sound like polish and are not.

**First.** The editor's chrome above the document is a back-link band and a
heading. The shell already provides the way back, so the band goes; what remains
above the document is the action bar, which is one row.

**Still.** Three things in this change can move the page, and all three are
disallowed:

- **The rail changing height between tabs.** Templates is tall, Design is short.
  If the rail is a grid row, the row's height is the taller of the two and the
  document shifts when it changes. The rail is therefore given a stable box:
  the panels do not size the layout.
- **The line controls appearing.** Same problem, inside the Design tab.
- **Scrolling.** The rail is sticky, so the column stays put while the document
  moves under it — which is the behaviour asked for, and the one a
  `position: static` rail loses.

The paginator is the fourth candidate and is already handled: it writes margins
onto blocks rather than restructuring the flow, precisely so a repagination
cannot move what the candidate is looking at.

### 6. Motion is short, and optional

Tabs cross-fade over ~150ms; the popover fades and rises 4px. Anything longer
reads as the interface being slow, and anything that moves further reads as
decoration on a working tool.

All of it sits behind `prefers-reduced-motion`, where the transitions become
instantaneous rather than merely faster — a vestibular trigger is not fixed by
being brief.

## Risks / Trade-offs

- **The auto-switch is the risk and the reason.** Bounded by decision 2's
  asymmetry; the rule most likely to be got wrong is "fire on a change of
  selection, not the presence of one", and it has a test.
- **Two tabs is a ceiling, not a floor.** `document-styling` (#36) adds density,
  accent, themes and section spacing to the Design tab, which will make it the
  long one. A third tab is the point to stop and ask whether the rail needs its
  own organisation rather than another tab.
- **The document's settings are no longer visible at rest.** Stated in
  decision 1 as the price of the reversal, so it is not rediscovered as a defect.

## Migration Plan

None for stored data. `OfferedTemplateSchema` gains a required `columns`, which
is a response shape rather than anything at rest.

## Open Questions

None.
