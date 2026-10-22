## 1. The column count becomes a fact (`libs/core`)

- [x] 1.1 `libs/core` — `columns: 1 | 2` on every `TEMPLATES` entry, and on `OfferedTemplateSchema`
      so it reaches the client. Structured data, **never** parsed out of `ats` (`design.md`,
      decision 3). Not named `badge`: that field is operator configuration and means the opposite
      kind of thing.
- [x] 1.2 `libs/core` — tests: every entry has a column count; it **agrees with** the guarantee text
      rather than being extracted from it (a template whose guarantees say two columns has
      `columns: 2`, and the reverse); `resolveTemplates` passes it through.

## 2. Two tabs, following the selection (`apps/web`)

- [x] 2.1 `apps/web` — `ControlRail.tsx`: a tab bar and two panels with the standard tab semantics
      (`role="tablist"`, `aria-selected`, arrow-key movement, panels labelled by their tab).
      **Named `Style`, not `Design`** — caught by an existing test rather than by review:
      `template-editing` requires this surface to be called the **Editor**, never the Designer, and
      `EditResume.spec.tsx` asserts the word "Design" is absent from the screen. `Style` is also the
      domain's own word (`DocumentStyle`), so the collision resolved into the better name.
- [x] 2.2 `apps/web` — the tab follows the selection, **asymmetrically** (`design.md`, decision 2):
      a _change_ of selection to something editable opens Design; choosing to change template opens
      Templates; deselection changes nothing; a tab the candidate opened deliberately holds until
      the selection changes again. Fires on a **change** of selection, not on the presence of one —
      the naive effect gets this wrong and overrides the tab bar on every render.
- [x] 2.3 `apps/web` — the Style panel holds the document's typography and the selected line's
      controls, still in two groups under headings naming their scope. The line group keeps its
      instruction when nothing is selected.
      **The screen's framing note sits OUTSIDE both panels**, which was not planned: on the career
      record that note carries a "Tailor it to a job" link, and putting it in a panel hid a call to
      action behind a tab. `GlobalResume.spec.tsx` failed on it. It belongs to the rail, not to
      either half of it.

## 3. The badge replaces the disclosure (`apps/web`)

- [x] 3.1 `apps/web` — `TemplateRail.tsx`: each card carries a `1 column` / `2 columns` badge from
      `columns`. The operator `badge` stays separate and is drawn differently — two things called
      badge is exactly what the catalog separates them to avoid.
- [x] 3.2 `apps/web` — the `<details>` panel is removed. The guarantees move behind the badge, which
      is a real button naming what it opens, and the popover is titled for a candidate ("What a
      screener sees") rather than with jargon. The guarantee list itself is unchanged in wording
      and order.
- [x] 3.3 `apps/web` — the popover is keyboard-reachable and dismissible (`Escape`, click-away), and
      returns focus to the badge.

## 4. The document first, and still (`apps/web`)

- [x] 4.1 `apps/web` — `EditResume.tsx` / `GlobalResume.tsx`: remove the chrome above the document
      that the shell already provides, so the resume is the first substantial thing on the screen.
- [x] 4.2 `apps/web` — the rail cannot move the document: the panels do not size the layout, so a
      tall Templates tab and a short Design tab leave the canvas where it is (`design.md`,
      decision 5).
- [x] 4.3 `apps/web` — the rail stays in view while the document scrolls.
- [x] 4.4 `apps/web` — transitions: ~150ms cross-fade between panels, a 4px rise on the popover, and
      **instantaneous** under `prefers-reduced-motion` — not merely shortened, because a vestibular
      trigger is not fixed by being brief.

## 5. Tests

- [x] 5.1 `apps/web` — tab semantics: a tablist naming both tabs, one selected, panels labelled, and
      every tab reachable whatever the selection is.
- [x] 5.2 `apps/web` — the auto-switch, all four rules: selection opens Design; template choice
      opens Templates; deselection changes nothing; a deliberate tab choice survives until the
      selection changes.
- [x] 5.3 `apps/web` — every offered template is present in the chooser, each with a badge matching
      the catalog's `columns`.
- [x] 5.4 `apps/web` — the guarantees are absent from the rail until the badge is operated, and are
      then presented in full.
- [x] 5.5 `apps/web` — no instructional line and no page title above the document.
- [x] 5.6 `apps/web` — the line controls still appear with the selection, reflect the field's
      formatting, and stay in a different group from the document's.

## 7. Corrections found by looking at the built screen

Everything below is a defect or a gap in what sections 1–5 shipped, found by opening
the editor rather than by review. Recorded here rather than silently patched.

- [x] 7.1 `apps/web` — **`undefined columns` on every badge.** The badge read `columns` off the
      SERVED list, and the running API predated the field. An API one deploy behind the web app is
      a normal state, and the badge did not degrade — it printed `undefined` in the one place a
      candidate is told what a screener sees. `columns` is a renderer-bound fact and the renderer
      is in this bundle, so it is now resolved from the LOCAL catalog, with the served value as a
      fallback. Test: a served list with the field stripped still badges every card correctly.
- [x] 7.2 `apps/web` — **the crash on the mirror skew, closed at the same time.** A served template
      the bundle has no miniature for made `<Thumb />` render `undefined`, which throws and takes
      out the whole rail — a web bundle one deploy behind an API was a blank editor. The served
      list is now filtered to what this client can draw, so a skew is a missing card. This is the
      hardening flagged twice during #47 and #48 and deferred both times; the `undefined` badge is
      what showed it was not hypothetical.
- [x] 7.3 `apps/web` — **the rail's width is fixed at `17rem`, and the cards are two per row.**
      `auto-fill` derived the column count from the available width: it settled at two in a 13rem
      rail and at three once the rail widened, so four templates drew as **3 + 1** with a lone card
      on its own row. Two is stated rather than derived, which is what a fixed width buys.
- [x] 7.4 `apps/web` — **the duplicated word removed.** The panel carried a `TEMPLATE` heading
      directly under a tab labelled `Templates` — the same word twice in 40 pixels.
- [x] 7.5 `apps/web` — the badge is a **quiet centred chip**, not a bordered full-width box. Two
      outlined boxes per cell, four cells, read as eight controls rather than four templates.
- [x] 7.6 `apps/web` — the Style tab is **descriptive**: `Typeface & size` over "Applies to the
      whole document", `Selected line` over "Overrides the document for this line only", and a note
      under each group for the thing a candidate would otherwise have to discover — that size is a
      multiplier on the template's own type, and that pressing an active control again clears it
      back to the template. `Ink` is now `Colour`, because ink is our word, not theirs.

## 8. Save and export leave the editor

- [x] 8.1 `apps/web` — `shell/TopBarActions.tsx`: a context-held slot the shell owns and a portal a
      screen renders through. A portal rather than an `actions` prop threaded down the router — the
      screens with actions are two of a dozen, and every route between would have carried a prop it
      does not use.
- [x] 8.2 `apps/web` — outside a shell the actions render **in place** rather than being dropped. A
      component that silently discards its own buttons when mounted somewhere unexpected is one
      whose tests pass while the buttons are gone.
- [x] 8.3 `apps/web` — `TopBar` renders the slot before the account cluster; `AppShell` holds the
      node in **state**, not a ref, because a portal target has to trigger a re-render once it
      exists or the screen mounts against `null`.
- [x] 8.4 `apps/web` — `ActionBar.tsx` and its suite deleted; `DocumentWorkbench` loses its
      `actions` prop and no longer knows that saving exists. `EditResume` and `GlobalResume` render
      their own actions through the portal.
- [x] 8.5 `apps/web` — `TopBarActions.spec.tsx`: renders into the slot when there is one, and in
      place when there is not. `EditResume.spec.tsx`'s bar assertion rewritten: the two actions stay
      adjacent, and the editor draws no `.fmt` bar at all.

## 9. Two panes, one viewport

- [x] 9.1 `apps/web` — the editor is pinned to the viewport: `shell.css` gives the shell, its body
      and `shell__main` a bounded height and `overflow: hidden` on this screen, so the app itself
      has nowhere to scroll.
- [x] 9.2 `apps/web` — the canvas and the rail each get `overflow: auto` and
      **`overscroll-behavior: contain`**, so reaching the end of one does not chain into what is
      behind it.
- [x] 9.3 `apps/web` — the rail stops being `position: sticky`. It stuck against a page that no
      longer scrolls; a full-height pane with its own scrollbar is the same effect without the
      trickery.
- [x] 9.4 `apps/web` — **`align-items: start` → `stretch`, which is the bug this nearly shipped
      with.** `start` was right while the rail was sticky, and with the panes scrolling it made the
      canvas shrink-wrap its content: it grew to 2172px inside an 992px viewport, the overflow was
      clipped by the shell rather than scrolled, and **the foot of the resume was unreachable**. A
      pane that shrink-wraps its content is a pane with nothing to scroll.
- [x] 9.5 `apps/web` — lifted below `60rem`: two fixed-height scrollers on a narrow screen are
      worse than a page that simply scrolls.
- [x] 9.6 Verified in a browser, measured: the page is not scrollable; the canvas is 818px against
      2184px of content and scrolls to its own end (`atBottom`) with the rail and page moving 0;
      the rail forced to 300px scrolls to its own end with the canvas and page moving 0.

## 6. Close-out

- [x] 6.1 Repo — `pnpm nx format:check`, `pnpm nx run-many -t lint typecheck test build`.
- [x] 6.2 `openspec` — `openspec validate editor-tabbed-rail --strict`.
- [x] 6.3 `openspec` — ROADMAP: a row at 48, `latex-render-service` renumbered 48 → 49.
- [x] 6.4 Verified in a browser against the real `DocumentWorkbench` (temporary Vite harness,
      deleted afterwards). Measured, not judged: - a real click on the summary moved the rail to **Style**, with the line controls present and
      `Document colour` / `Line colour` resolving to the sections `Type` / `Selected line`; - opening **Templates** by hand with that same line still selected **stayed** on Templates —
      the asymmetry rule, which is the one an effect keyed on "is something selected" gets wrong; - switching tabs moved the document by **0px**, both directions; - scrolling 170px moved the rail's top by **0px** and left the document's internal content
      offset unchanged by **0px** — nothing reflowed; - the badge reads `Cobalt: 2 columns. What a screener sees`, opens 5 guarantees under the
      title "What a screener sees", closes on Escape and returns focus to itself.
- [x] 6.5 The document sits higher: the rail's tallest block (the guarantees panel) is gone, and
      `.shell__main:has(.designer)` pulls the shell's top padding from `--space-6` to `--space-3`.
      **Caveat, stated rather than glossed:** the harness renders the workbench without `AppShell`,
      so the `:has()` rule was written and reasoned about but not exercised against the real shell —
      that needs the signed-in app. What WAS measured is that the document starts immediately below
      the one remaining band of controls.
