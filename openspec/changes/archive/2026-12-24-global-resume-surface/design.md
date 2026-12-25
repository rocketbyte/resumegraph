## Context

The editor built across #29–#37 is a good document editor bound to the wrong thing.
`EditResume.tsx` takes a `runId`, fetches `GET /runs/:id`, reads `result.resume_object`
and `presentation`, and saves through `PUT /runs/:id/presentation`. Every one of
those is a run. The global resume is a document with no run behind it, and its edits
are not an overlay — there is no writer output underneath to preserve.

So the question this change actually has to answer is: what is the smallest change
to the editor that lets it edit two different things, without making the resume
overlay's guarantees weaker for the run that still needs them?

## Goals / Non-Goals

**Goals:**

- A candidate can create a career record with no document and no model call.
- A candidate can read, edit and delete their record.
- The editor serves both callers without either losing a guarantee.
- Where the content came from is visible.

**Non-Goals:**

- Export from the record; building it from an upload (#41); any AI assistance;
  any change to the tailored-resume flow.

## Decisions

### 1. The editor takes a document and a save function; it does not fetch

`EditResume` splits in two. The **screen** owns loading, saving and the specific
chrome of its route. The **editor** takes what it edits:

- the resume object to display,
- the presentation (template, formatting, composition) to display it with,
- `onChange` / `onSave`, supplied by the screen.

The run screen keeps exactly today's behavior: it loads the run, applies the overlay,
and saves an overlay. The global-resume screen loads the profile, edits
`profile.resume` directly, and saves the whole record.

_Alternative — give the profile a presentation overlay too, so both callers are
identical._ Rejected. An overlay exists to keep the writer's output intact
underneath, so an edit stays reversible and the grounding record survives. Nothing
generated the profile's resume, so there is nothing underneath to protect: an
overlay over it would be a diff against a base that only ever changes when the diff
does. Two writers, one for each caller, is honest; one writer pretending both
documents have the same structure is not.

_Consequence to watch:_ the profile still needs a **template and formatting**
choice, which today lives in `ResumePresentation`. It keeps living there — the
profile carries a presentation for its own display, with an empty `edits` list,
because the edits _are_ the record. That is stated in the schema comment so nobody
later "fixes" the empty list.

### 2. Start from scratch produces a placeholder document, not a wizard

The alternative is a multi-step form: add a role, add another, add education, add
skills. It is the obvious design and it is worse for this product.

A resume is a document, and the candidate is about to spend an hour in an editor
that shows them a document. A wizard that collects the same facts through a
different metaphor means learning two interfaces and discovering, at the end, that
the thing they built does not look how they expected. The placeholder mechanism
from #37 already solves this exactly: sections arrive with text that says what
belongs there, that can never be stored as content, and that is omitted from
export. A from-scratch profile is one whose sections are all in that state.

So the form asks only for what a placeholder cannot stand in for — the name, and
whatever contact details the candidate chooses to show — and then puts them in the
editor, looking at their own resume with every section labelled by what it is for.

_Risk accepted:_ a candidate could abandon this and leave a profile that is a name
and placeholders. That record renders as nearly empty, reports itself as such, and
is one confirmed click to delete. The alternative — no profile until it is complete
— means a partial career record is unsaveable, which is the wrong failure.

### 3. Global resume is first in the sidebar

`Documents` is first today. The record goes above it, because the navigation should
read in the direction the data flows: the global resume is the source, tailored
documents are derived from it, cover letters are derived from those.

This is also the cheapest way to teach the model of the product. A candidate who
sees "Global resume" above "Documents" on their first visit has been told the
central idea without a paragraph of onboarding copy.

### 4. Sources are shown as a panel, and per-field on selection

Two disclosures, because they answer two different questions.

"What is this record built from?" is a property of the whole profile — a short list
of sources with their kind and date. It belongs beside the document and is readable
at a glance.

"Why does it say _this_?" is a property of one field, and is only asked while
looking at that field. It rides on the existing selection: selecting a line already
shows its formatting controls, and it now also shows what supports it.

Before #41 this is nearly empty and that is deliberate. A panel introduced together
with the ingestion that populates it would be designed against one example. Shipping
it while the answer is "you typed this" makes the honest case visible first.

### 5. The privacy statement lives on the screen, not in a policy

The record is kept until deleted, which is different from everything else the
product stores. A candidate cannot consent to a trade they are not shown, and
burying it in a settings page means the people who read it are not the people making
the choice.

So the screen states it where the record is, in one sentence, with the delete beside
it. The delete is confirmed (typed confirmation is overkill for a record the owner
can rebuild; a confirmation dialog naming what will be removed is not), removes the
record, and explicitly leaves runs and documents alone — which the dialog says,
because "delete my global resume" could reasonably be read as deleting everything.

### 6. No export, stated on the screen

The record is longer than any template's ATS guarantee holds for, and a download
button is an invitation to send it to an employer. Suppressing the control silently
would leave candidates hunting for it; saying "this is your record, not a document
to send — tailor it to a job to get one" turns a missing feature into an explanation
of how the product works, and links to the flow that does produce a document.

## Risks / Trade-offs

- **Splitting the editor could regress the run editor** → The refactor is
  behavior-preserving by construction: the run screen keeps its own load and save
  and passes what it already had. The existing editor test suite runs unchanged
  against it, and that is the acceptance criterion.
- **A from-scratch profile may be very sparse for a long time** → It reports what it
  has, is never treated as complete, and #42 refuses to ground a run on a record
  that is all placeholder rather than tailoring from nothing.
- **Two save paths mean two ways to lose work** → Both go through the same autosave
  and undo behavior from #35. The profile's save additionally carries the version
  check from #39, so the conflict case is refused rather than silently merged.
- **"Global resume" and "Documents" could read as the same thing** → The empty
  state and the no-export copy both say what the difference is, and the ordering
  teaches it. If it still confuses people, the fix is copy, not structure.

## Migration Plan

None. No stored shape changes, no endpoint changes, and an account with no profile
is a state #39 already defined and every reader already handles.

The editor refactor changes no stored data and no rendered output. Rollback is the
previous bundle; a profile created before a rollback is simply unreachable until the
next deploy, and is not read by anything else.

## Open Questions

- Whether the sources panel should be collapsed by default. #33's reasoning about
  the ATS guarantees ("read once and then never again") probably applies, but the
  panel is the visible proof of the product's central claim, and hiding proof by
  default is a different decision from hiding reassurance. Decide once #41 makes it
  non-trivial.
- Whether the profile's template choice should default to the last template the
  candidate used on a tailored resume. It is a nice touch and it couples two records
  that are otherwise independent; left until someone asks.
