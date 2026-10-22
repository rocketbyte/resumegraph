# editor-tabbed-rail

## Why

`editor-control-rail` (#47) put every control that governs the document into one
column and stacked them as sections, on the reasoning that a tab hides state and
that a "this line" tab would be empty for most of a session.

Seen in use, the column is long and the document sits low. The rail runs
chooser → description → guarantees → type → note → line, and the reader scrolls a
side column to reach a control while the thing they are editing sits beside it.
The document — the only part of this screen anyone came for — starts below a
back-link band, a heading and a paragraph of chrome.

**And the objection to tabs turns out to be answerable.** #47 rejected them
because a tab hides state and because the line tab would usually be blank.
Neither holds once the tab **follows the selection**: clicking a line in the
document switches to the tab that formats it, so the controls are never hidden
from someone who wants them and the blank tab is never the one you are looking
at. That mechanism was not on the table when #47 chose, which is why this change
reverses that decision rather than re-arguing it.

## What Changes

- **The rail becomes two tabs**, and the tabs follow what the candidate is
  doing:

  | Tab           | Holds                                                                  |
  | ------------- | ---------------------------------------------------------------------- |
  | **Templates** | every offered template, as cards, each carrying a structural badge     |
  | **Design**    | typeface, size, document colour — and the selected line's own controls |

- **The tab follows the selection.** Selecting anything editable in the document
  moves the rail to **Design**, where the controls that act on it are. Choosing
  to change template moves it back to **Templates**. A candidate never operates
  the tab bar to reach the control they just asked for.

- **The ATS disclosure is replaced by a badge on each card.** The panel is gone
  from the rail. Each card carries the one property that actually distinguishes
  the templates from one another and that a screening system reads differently —
  **how many columns it is** — and the badge is also the way to read that
  template's guarantees in full.

- **`columns` becomes a fact in the catalog, not prose to be parsed.** The badge
  cannot be produced by reading `ats` strings: that is a renderer-bound claim
  expressed as English, and parsing it would make the badge silently wrong the
  first time a sentence is reworded. `libs/core` gains a structured `columns`
  per template, and a test holds it against the guarantee text and the renderer.

- **The document moves up.** The editor's chrome above the document is reduced
  to what the shell needs, so the resume is the first substantial thing on the
  screen.

- **The document stays still.** Scrolling, switching tabs, and revealing the
  line controls SHALL NOT move or reflow the document. A control panel that
  changes height must not shove the page the candidate is reading.

- **Transitions are smooth and short**, and honour a reduced-motion preference.

- **Save and export leave the editor entirely.** They move into the shell's own
  top bar, and the editor's action bar is deleted rather than shrunk — so there
  is now **no band of chrome at all** between the controls and the document.
  That needs the shell to accept a screen's actions, which is a change to
  `app-shell`: a slot in the top bar that a screen portals into, so the dozen
  routes with no actions need no knowledge of the mechanism.

## Non-goals

- **No new styling capability.** The controls are the ones that exist. Density,
  accent, section spacing and themes remain `document-styling`'s (#36) to
  introduce; this change decides only how the rail is organised.
- **No change to the overlay, the save path, or anything stored.** `columns` is
  catalog data describing a renderer, never part of a document.
- **No change to the templates themselves**, their miniatures, or their
  guarantees. The guarantees move from a panel to a popover; not one word of
  them changes.
- **No LLM call, no metering, no new endpoint, no migration.**

## Capabilities

### Modified Capabilities

- `template-editing`: the rail SHALL organise its controls as **tabs** rather
  than stacked sections; the active tab SHALL follow the candidate's selection;
  the ATS guarantees SHALL be reached from a badge on the template rather than a
  disclosure beneath it; the document SHALL be the first substantial thing on
  the screen; and neither scrolling nor changing tabs SHALL move the document.
- `template-rendering`: the catalog SHALL carry each template's **column count**
  as structured data, and the served list SHALL carry it too.
- `app-shell`: the shell's top bar SHALL carry the **current screen's own
  primary actions**, so a screen with actions draws no second bar above its
  content.

## Impact

**Code**

- `libs/core/src/lib/template.ts` — `columns` on every catalog entry and on
  `OfferedTemplateSchema`; `resolveTemplates` passes it through.
- `apps/web/src/features/template/ControlRail.tsx` — two tab panels, the
  selection-driven tab, and the transition.
- `apps/web/src/features/template/TemplateRail.tsx` — cards gain the badge; the
  `<details>` panel is replaced by the badge's popover.
- `apps/web/src/features/template/designer.css` — the tab bar, the panels, the
  popover, the reduced chrome, and the rules that keep the document still.
- `apps/web/src/routes/EditResume.tsx`, `GlobalResume.tsx` — chrome above the
  document reduced; their save/export actions portalled into the shell's bar.
- `apps/web/src/shell/TopBarActions.tsx` — **new**: the slot, its provider, and
  the portal. Outside a shell it renders in place rather than dropping the
  actions, because a component that silently discards its own buttons is one
  whose tests pass while the buttons are gone.
- `apps/web/src/shell/TopBar.tsx`, `AppShell.tsx` — the slot's home, before the
  account cluster.
- `apps/web/src/features/template/ActionBar.tsx` — **deleted**. #47 emptied it
  to two verbs; this removes the band.

**Contracts and data**

- `OfferedTemplateSchema` gains a required `columns`. **Additive for stored
  data** — no document holds an offered template; it is a response shape. A
  client older than the API tolerates the extra field; a client newer than the
  API is the case `editor-control-rail`'s successor has to handle, and it is the
  same one that made `cobalt` flicker: the served list is authoritative about
  what is offered, and a field it does not send is absent rather than wrong.

**Cost**

- **Zero LLM spend change.**

**PII**

- None added. The rail shows control labels, template names and column counts.

**Risk**

- **A tab that moves under the candidate is worse than one that does not
  move.** The auto-switch is the whole reason tabs are acceptable here, and it
  is also the thing most likely to feel like the interface fighting the user.
  Bounded in `design.md`, decision 2: it fires on selection, never on
  deselection, and never while the candidate is operating the tab bar.
- **Replacing a disclosure with a popover can bury the guarantees.** They are
  the product's trust claim, not marketing copy. The badge is a real control
  with an accessible name, the popover is keyboard-reachable, and a scenario
  holds the full list to being readable — the requirement is modified in how it
  is reached, not in whether it can be.
- **This reverses a decision made two changes ago.** Recorded as a reversal with
  its reason rather than quietly restated, so the record says what happened.
