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

## 2b. The sidebar moves first, then the document re-fits

- [x] 2b.1 `apps/web` — after the collapsed flag changes, wait 2s before announcing the new room.
      ONE wait: it outlasts the sidebar's own 200ms transition many times over, so it both keeps
      anything from measuring a column that is still changing size and provides the beat between
      the two movements. Chosen by eye — it is well past what any measurement needs, so retuning it
      is a judgement about how the pair of movements reads.
- [x] 2b.2 `apps/web` — no `transitionend` listener. It would need feature detection and a timeout
      backstop for `prefers-reduced-motion` (which removes the transition, so the event never
      fires), and would make the total wait the transition PLUS the pause — two numbers to reason
      about where one will do.
- [x] 2b.3 `apps/web` — announce as a `resize`: `useFitZoom` and the paginator already listen for
      it, `scope:templates` stays ignorant of the sidebar, and the memoised editor gains no prop.
- [x] 2b.4 `apps/web` — skip the announcement on mount. Nothing has moved, and the first layout is
      a plain render rather than a transition.
- [x] 2b.5 `apps/web` — a plain constant, not a token: nothing in CSS reads the pause, and if a
      stylesheet ever needed it, it would have stopped being a pause and become part of an
      animation.
- [x] 2b.6 `apps/web` — cancel a pending wait when the sidebar moves again inside it. Two seconds
      is ample time to change your mind, and a late announcement would re-fit the document for a
      width it no longer has — the longer the pause, the more this matters.

## 3. Tests

- [x] 3.1 `apps/web` — `SidebarCollapse.spec.tsx`: claimed once ready and not while loading; an
      open sidebar comes back; a collapsed one is unchanged at both boundaries; a claim is never
      written to storage; the candidate can overrule a claim and it survives leaving.
- [x] 3.2 `apps/web` — every case re-renders ONE tree rather than mounting a fresh one, so the
      provider keeps its state across the navigation exactly as it does in the app.
- [x] 3.3 `apps/web` — the ORDER, which is the request: the menu hidden immediately, nothing
      announced for the whole wait (checked past the 200ms transition, then to the last
      millisecond), exactly one announcement after it, the same on the way back, nothing on mount,
      and a wait abandoned when the sidebar moves again inside it. On fake timers, so the suite
      asserts the sequence rather than waiting out a constant.

## 4. Close it out

- [ ] 4.1 Confirm by eye that the rail closing as the document lands reads as the screen settling
      rather than as a jolt — the one thing a test cannot judge.
- [x] 4.2 `nx run-many -t test lint build -p web` green.
- [x] 4.3 `openspec validate editor-claims-the-sidebar --strict`.
