## 1. The flag learns the difference between a choice and a claim

- [x] 1.1 `apps/web` — split `SidebarCollapseProvider`'s state into `chosen` (persisted, the
      candidate's) and `claimed` (in memory, a screen's), showing `chosen || claimed`
      (`design.md` D1). No new attribute and no new stored key: the claim resolves into the flag
      `shell-collapsible-sidebar` (#49) already owns.
- [x] 1.2 `apps/web` — persist `chosen`, never the effective value. A session that ends inside the
      editor must not leave the device preferring a rail.
- [x] 1.3 `apps/web` — the toggle sets `chosen` to the negation of what is ON SCREEN and clears any
      claim (D3). Negating the stored value instead would make Expand do nothing on the one screen
      that claims the width.
- [x] 1.4 `apps/web` — put `setClaimed` in a SECOND context whose value never changes identity, so
      a claiming screen never re-renders on account of the sidebar (D2). This is the constraint the
      file already documents about `TemplateEditor`'s memo.
- [x] 1.5 `apps/web` — `useSidebarClaim(active)` holds the claim while `active` and releases it on
      unmount.

## 2. The editor claims it

- [x] 2.1 `apps/web` — `EditResume` calls `useSidebarClaim(Boolean(presented && base))`: the
      document being ready, not the route being mounted (D4). Called before the early returns, so
      the three non-editor branches of this route claim nothing.
- [x] 2.2 `apps/web` — no other screen claims. Width is only worth taking where a document renders
      at real size.

## 3. Tests

- [x] 3.1 `apps/web` — `SidebarCollapse.spec.tsx`: claimed once ready and not while loading; an
      open sidebar comes back; a collapsed one is unchanged at both boundaries; a claim is never
      written to storage; the candidate can overrule a claim and it survives leaving.
- [x] 3.2 `apps/web` — every case re-renders ONE tree rather than mounting a fresh one, so the
      provider keeps its state across the navigation exactly as it does in the app.

## 4. Close it out

- [ ] 4.1 Confirm by eye that the rail closing as the document lands reads as the screen settling
      rather than as a jolt — the one thing a test cannot judge.
- [x] 4.2 `nx run-many -t test lint build -p web` green.
- [x] 4.3 `openspec validate editor-claims-the-sidebar --strict`.
