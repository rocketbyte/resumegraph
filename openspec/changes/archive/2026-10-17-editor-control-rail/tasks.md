## 1. Reconcile with `document-styling` (#36)

- [x] 1.1 `openspec` — a forward-reference note on #36's tasks 3.1 and 3.2: the density, accent and
      theme controls are built in `FormatToolbar` because #36 is ordered first, and this change
      relocates them into the rail. Sequencing recorded so it is deliberate rather than discovered
      by whoever implements #36.
- [x] 1.2 `openspec` — confirm no spec-level conflict: #36's requirement says the editor SHALL offer
      density, accent and section-spacing controls, and is placement-agnostic. **Section spacing
      stays presented with its section in the document** — #36 requires that explicitly and this
      change does not touch it.

## 2. The rail becomes a control column (`apps/web`)

- [x] 2.1 `apps/web` — a new `ControlRail.tsx` takes the document style, the selection and their
      change handlers and renders three labelled sections. `TemplateRail.tsx` stays, reduced to the
      **Template** section: its `<nav>` became a `<section>` and nothing else moved, which is what
      let its 13 existing tests pass untouched (5.7).
- [x] 2.2 `apps/web` — the **Type** section: typeface, size scale and document ink moved out of
      `FormatToolbar`'s `Document` group verbatim. Same controls, same catalogs, same handlers.
- [x] 2.3 `apps/web` — the **This line** section: emphasis, alignment and line ink moved out of
      `FormatToolbar`'s `Selected line` group. Rendered when a field is selected; when none is, the
      section keeps its heading and carries the instruction in place of the controls
      (`design.md`, decision 3).
- [x] 2.4 `apps/web` — the section is **pinned to the foot of the rail while a line is selected**, so
      the controls are reachable without scrolling (`design.md`, decision 4). Not scroll-into-view:
      moving the rail under the cursor at the moment of a click reads as the page jumping.
- [x] 2.5 `apps/web` — accessibility: the rail stops being a bare `nav` labelled "Resume templates"
      and becomes a labelled region containing three labelled groups. The chooser keeps its current
      card semantics (`aria-pressed`), which are not part of this change.

## 3. The action bar (`apps/web`)

- [x] 3.1 `apps/web` — `FormatToolbar.tsx` is replaced by `ActionBar.tsx`: it gave up both groups,
      and what is left is save and export. Renamed rather than emptied in place, because a file
      called `FormatToolbar` that carries no formatting is a lie a future reader has to discover.
      The control primitives it owned (`InkSwatches`, `AlignIcon`) moved to `controls.tsx`, shared
      by the rail's sections — one definition, so the document's ink and a line's ink cannot drift
      apart in appearance.
- [x] 3.2 `apps/web` — `DocumentWorkbench.tsx`: style, selection and their handlers routed to the
      rail instead of the bar; `designer__hint` deleted, because the instruction now lives in the
      section it explains.

## 4. Layout (`apps/web`)

- [x] 4.1 `apps/web` — `designer.css`: the rail goes `13rem` → `16rem`; the space comes from the
      canvas's slack, not from the document, which stays a fixed 8.5in and is already scaled below
      `75rem` (`design.md`, decision 6).
- [x] 4.2 `apps/web` — section rules: heading, separation, and the pinned foot. **The single-column
      collapse did NOT still behave, and the regression was mine**: `max-height`, `overflow-y` and
      the pinned section are what make the rail a column beside the document, and stacked above it
      at full width they turn the rail into a short scrolling box with a section pinned to the
      bottom of _that box_ rather than to the screen. All three are now unset below `60rem`. Found
      by checking the breakpoint (6.5), not by a test.
- [x] 4.3 `apps/web` — `toolbar.css`: remove the rules for the two groups the bar no longer has;
      check nothing else referenced `.fmt__group`, `.fmt__label`, `.fmt__stepper` or
      `.fmt__segmented` before deleting them.

## 5. Tests

- [x] 5.1 `apps/web` — `ControlRail.spec.tsx` (new; the rail is a new component, so its suite is
      new too and `TemplateRail.spec.tsx` keeps holding the chooser): three sections, in order, each with a heading; no
      section is behind a tab or a mutually-exclusive control; the template section's chooser,
      description and disclosure are contiguous with nothing interleaved.
- [x] 5.2 `apps/web` — with nothing selected: the selected-line section is present and named, has no
      emphasis/ink/alignment control, and states how to reveal them. With a selection: the controls
      are present and reflect the field's current formatting.
- [x] 5.3 `apps/web` — the document's typeface, size and ink are all readable from the rail without
      operating a control.
- [x] 5.4 `apps/web` — a document control and a line control are never in the same group: with a
      line selected, the two ink controls resolve to different sections, each under a heading
      naming its scope.
- [x] 5.5 `apps/web` — `ActionBar.spec.tsx` (`FormatToolbar` and its suite are deleted — a
      “FormatToolbar” carrying no formatting is exactly the drift this repo's comments warn about):
      the bar carries save and export and no formatting control. The four save states are asserted
      where they always were, in `EditResume.spec.tsx`, which this change did not disturb.
- [x] 5.6 `apps/web` — no instructional line above the document.
- [x] 5.7 `apps/web` — the existing template-chooser tests pass **unchanged**: moving the chooser
      into a section must not alter what it does, and the tests that already hold it there are the
      evidence.

## 6. Close-out

- [x] 6.1 Repo — `pnpm nx format:check`, `pnpm nx run-many -t lint typecheck test build`.
- [x] 6.2 `openspec` — `openspec validate editor-control-rail --strict`.
- [x] 6.3 `openspec` — ROADMAP: a row at 47, `latex-render-service` renumbered 47 → 48 in the same
      edit.
- [x] 6.4 Verified in a browser against the real `DocumentWorkbench` (a temporary Vite harness, so
      no account or completed run was needed; deleted afterwards). Measured rather than eyeballed:
      rail exactly `16rem`; sections `['Template','Type','Selected line']` in that order; zero
      `role="tab"`; no `.designer__hint`; the bar's buttons are exactly `['Save','Download']`; the
      two ink groups resolve to different sections (`Document colour` → Type, `Line colour` →
      Selected line); typeface, size and ink all readable at rest. Selecting a line replaces the
      instruction with the controls, as specified.
      **Decision 4 exercised properly**: the OS clamps window resizing here, so the rail was forced
      to a 420px box against 801px of content to make it genuinely scroll — the selected-line
      section then sat flush to the rail's bottom (`0px`) at the top, middle and bottom of the
      scroll range.
- [x] 6.5 Verified at the **single-column breakpoint** — and it is the step that earned its place:
      it found the regression recorded in 4.2. After the fix, the rail stacks above the canvas at
      full width, scrolls with the page rather than inside itself, keeps all three sections, and
      drops the pin. **Caveat, stated rather than glossed:** window resizing is clamped in this
      environment (`innerWidth` stays 1680), so the breakpoint was exercised by applying the same
      rules the media query applies, which checks the _arrangement_ and not that the query fires.
      The query itself is unchanged from before this work.
