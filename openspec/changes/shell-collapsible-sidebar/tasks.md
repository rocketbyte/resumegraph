## 1. The persisted flag (`apps/web`)

- [x] 1.1 `apps/web` — `shell/sidebarState.ts`: read, write and default the flag behind one module,
      modelled on `ui/theme.ts`, which already owns exactly this problem. Nothing else in the app
      touches `localStorage`, and storage being unavailable degrades to the session rather than
      throwing.
- [x] 1.2 `apps/web` — its own key, and **expanded** as the default, so a candidate who has never
      chosen sees the sidebar they saw yesterday.

## 2. The rail (`apps/web`)

- [x] 2.1 `apps/web` — the flag lives in **its own small context**, consumed by `Sidebar` and the
      toggle and by nothing else; the width reaches the layout as a CSS custom property rather than
      a React prop. **NOT `useState` in `AppShell` beside `drawerOpen`** (`design.md`, decision 7):
      that flag only changes on a narrow viewport where the route is a list, this one changes on a
      wide viewport where the route can be the editor, and a shell-level state change re-renders the
      route that builds `TemplateEditor`'s props — which is exactly what its `memo` depends on
      being stable.
- [x] 2.2 `apps/web` — `shell.css`: collapsing sets **`--sidebar-w` itself** on the shell root
      (`design.md`, decision 3). The grid, the drawer transform and the editor's layout already read
      that token and follow for free. **No second width is declared anywhere.**
- [x] 2.3 `apps/web` — the collapsed rules withdraw labels, the plan chip and the counts. The
      expanded rules are **not edited** — that is what makes "expanded is exactly what it was" true
      by construction rather than by comparison.
- [x] 2.4 `apps/web` — collapsing applies only above the drawer breakpoint. Below it the flag is
      ignored rather than reinterpreted (`design.md`, decision 2).

## 3. Names that survive the collapse (`apps/web`)

- [x] 3.1 `apps/web` — collapsed rows keep their text in the DOM, hidden visually with the existing
      `ui-visually-hidden` treatment, and each row carries an `aria-label`. **Not `display: none`**:
      that removes the label from the accessibility tree and turns every destination into an
      anonymous glyph, which is the failure mode of this pattern.
- [x] 3.2 `apps/web` — the plan chip and the counts are removed when collapsed rather than
      truncated, and restored on expand.

## 4. The toggle (`apps/web`)

- [x] 4.1 `apps/web` — `TopBar.tsx`: a toggle control reporting `aria-expanded`, present on every
      authenticated screen, so a collapsed sidebar is always escapable.
- [x] 4.2 `apps/web` — a keyboard shortcut for the same action, ignored while focus is in a text
      field or a `contenteditable` — the editor is full of both, and stealing a keystroke there
      would corrupt a résumé.

## 5. Tests

- [x] 5.1 `apps/web` — collapsed: every nav entry still exposes its section name; no entry is an
      unlabelled icon. This is the assertion a visual review cannot make.
- [x] 5.2 `apps/web` — the toggle reports `aria-expanded`, and flipping it changes the state.
- [x] 5.3 `apps/web` — the shortcut toggles; typing the same key in a field does not.
- [x] 5.4 `apps/web` — persistence: collapsed survives a remount; nothing stored means expanded;
      a throwing `localStorage` still renders the shell and still toggles for the session.
- [x] 5.5 `apps/web` — the plan chip and counts are absent when collapsed and present when expanded.
- [x] 5.6 `apps/web` — the existing shell tests pass **unchanged**. They assert the sidebar's
      contents and active-section behaviour, and this change must not touch either.

## 6. Close-out

- [x] 6.1 Repo — `pnpm nx format:check`, `pnpm nx run-many -t lint typecheck test build`.
- [x] 6.2 `openspec` — `openspec validate shell-collapsible-sidebar --strict`.
- [x] 6.3 `openspec` — ROADMAP: a row at 49, `latex-render-service` renumbered 49 → 50.
- [x] 6.4 Repo — **assert the bundle did not grow**: `package.json` unchanged, and the built asset
      sizes compared against the pre-change build (875 KB raw at the time of writing). The
      no-dependency claim is a requirement, so it is checked rather than asserted.
- [ ] 6.5 Verified in a browser, **measured, not judged**: expanded, the sidebar's width and the
      content area's left edge are identical to before the change; collapsed, the content area
      gains exactly the difference. Screenshot both states in light and dark.
- [ ] 6.6 Verified that toggling **does not re-render the routed content**: instrument a render
      counter on the editor's document (or profile it) and confirm a toggle costs a style
      recalculation, not a document re-render. The claim in decision 7 is the reason the state is
      shaped that way, so it is measured rather than assumed.
- [ ] 6.7 Verified in the **editor**, which is the screen with the least room to spare: collapsing
      does not break the two-pane scroll containment or the document's fixed 8.5in width.
- [x] 6.8 Verified at the **drawer breakpoint** (below 900px): the drawer behaves exactly as it does
      today whatever the persisted flag says. Checked against the CSSOM in the running app rather
      than by reading the source — all 7 `[data-sidebar='collapsed']` rules resolve under
      `(min-width: 901px)` and none is ungated, so below the breakpoint the flag is inert.

  **Remaining (6.5–6.7) need an authenticated session**, which is the user's to open — entering
  credentials is not something this agent does. The token override itself is already verified live:
  `--sidebar-w` computes 280px expanded, 5rem collapsed, 280px again on release.
