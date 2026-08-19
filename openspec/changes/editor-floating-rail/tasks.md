## 1. Move the panel to the trailing side

- [x] 1.1 `DocumentWorkbench.tsx` — put the canvas **before** the rail in the markup, and swap
      `designer`'s `grid-template-columns` to `minmax(0, 1fr) <rail>`. Reorder the **markup**
      (`design.md` D2), never `order` or `direction`: visual order and DOM order diverging is the
      classic reordering bug, invisible to anyone reviewing it in a browser and wrong for every
      keyboard and screen-reader user.
- [x] 1.2 Set to **18.5rem** (was 17rem flush) to pay for the panel's own padding. Keeps the width
      **fixed** (#47's reason still holds): it carries a 2-up template
      card grid, and a width that tracks the viewport reflows those cards 3 + 1. Settle the number
      against the real cards — as an inset card with its own padding it reads narrower than the
      same 17rem did flush (`design.md`, Open Questions).
- [x] 1.3 The canvas column **reserves** the panel's width. Floating is a presentation, not a
      removal from the layout — if the panel overlays, the right-hand column of every line of the
      résumé is covered.
- [x] 1.4 Give the panel a keyboard route that does not cross the document (`design.md` D2): a
      résumé is hundreds of editable fields, and "tab to the controls" must not mean "tab past all
      of them". This ships **with** 1.1, not after it — the reorder without it is a regression for
      exactly the users the reorder was meant to serve.

## 2. Make it a panel, and pin it

- [x] 2.1 `designer.css` — inset from the viewport edges, rounded from the token radius scale, one
      low wide shadow, one surface colour. **Drop the border**: shadowed and outlined together
      reads heavier than either (`design.md` D5). No new token.
- [x] 2.2 The panel's box is **fixed**: scrolling the document does not move it, changing tab does
      not move it, and its own content growing does not move it.
- [x] 2.3 **The contents scroll inside it** — and only the contents. The tab bar and the actions
      are chrome and sit outside the scroller (`.rail__scroll`), so nothing the candidate scrolls
      can carry the panel's own controls away. Bound the panel to the viewport with its own scroll
      container. This is the task most likely to be got wrong by doing exactly what was asked:
      "never scrolls" taken literally deletes every control below the fold on a laptop, which is
      the clipping bug #48 already fixed from the other direction (`design.md` D3).
- [x] 2.4 `overscroll-behavior: contain` on the panel's scroller, so a flick past the end of the
      controls does not chain into the document behind them — the same guard the two panes use.
- [x] 2.5 Below the breakpoint the panes already stack and the containment is already lifted; the
      panel becomes an **ordinary block** there. A card floating over a phone-width screen is the
      wrong shape, and a fixed panel on a stacked layout pins to the wrong thing.
- [x] 2.6 Space between the groups inside the panel rather than rules between them — #47's rule
      that a control acting on the document and one acting on the selected line are never in the
      same group is about grouping, and it is unaffected by how the groups are separated.

## 3. The actions move into the panel's head

- [x] 3.1 `ControlRail.tsx` — a **footer** below the controls, taking save and export, outside the
      panel's scrolling region. (First built as a head region above the tab bar; that put them
      inside the scroller, so reading down a long Style panel carried them off the top. Moved.)
- [x] 3.2 `EditResume.tsx` and `GlobalResume.tsx` — pass save and export to the rail instead of
      portalling them into `ScreenActions`. Both screens move; the editor is not half-migrated.
- [x] 3.3 **Do not delete `ScreenActions`.** It stays the shell's mechanism for a screen's actions
      (`design.md` D4) — removing a mechanism because its only two callers moved off it is how the
      next screen invents a private one.
- [x] 3.4 Carry the save state on the control and **re-assert the announcement at the new
      location**. Relocating a control is exactly the change that quietly drops a live region, and
      the state must never become a purely visual signal.
- [x] 3.5 **No print control** beside the PDF export, and **no email control at all**
      (`design.md` D4). The reference shows Download / Print / Email; this product's PDF *is* the
      print path, so both would be two controls for one action, and there is no email feature —
      which `template-editing` already forbids presenting.
- [x] 3.6 Export keeps offering exactly what it offers today, including naming the format the
      product does not produce. This change moves the control; it does not renegotiate what it
      offers.

## 4. Tests

- [x] 4.1 The document precedes the panel in the markup, and the panel sits on the trailing side.
- [x] 4.2 The panel is reachable from the keyboard without focus passing through the document's
      editable fields.
- [~] 4.3 NOT asserted by a test. Position under scroll is pure layout, and this app deliberately
      does not unit-test CSS — `stylesheets.spec.ts` says so and explains why ("would need a real
      browser and would be brittle"). **Verify in a browser**, and see 5.5.
- [~] 4.4 Same: reachability of overflowing controls is layout. **Verify in a browser.** This is
      the one most worth actually looking at, because it is the failure mode 2.3 warns about.
- [x] 4.5 Save and export are at the head of the panel, the editor draws no bar, and neither
      depends on the shell drawing one.
- [x] 4.6 Save state still distinguishes dirty / saving / saved / failed on the control, and is
      still announced.
- [x] 4.7 Exactly one control per action: no print control beside the PDF export, no email control.
- [x] 4.8 Everything #48 established still holds — tab follows selection, deliberate choice is
      respected, changing tab does not move the document. These assertions already exist; confirm
      they still pass rather than rewriting them.

## 5. Close-out

- [x] 5.1 `openspec validate editor-floating-rail --strict` passes.
- [x] 5.2 `pnpm nx run-many -t lint test typecheck -p web` passes.
- [x] 5.3 Confirm no new design token, and that the panel's radius, shadow and surface come from the
      existing scale — the same one the pricing cards were softened from.
- [ ] 5.4 **Sequencing.** STILL OUTSTANDING — the `app-shell` delta for the top bar's removal is
      not written. Do not archive this change before it exists.
      Original note:  This change assumes the shell draws no top bar. That removal is
      implemented but its `app-shell` delta is still unwritten — write it, or confirm it is written,
      before archiving this, so the two are not reconciled by accident (`design.md`, Risks).
- [ ] 5.5 **Needs a person.** Open the editor on a laptop-height screen with a long résumé. Does the
      panel read as resting on the page or as a floating obstruction? Is the document obviously the
      subject now? And scroll the résumé to its last page: does the panel sit still in a way that
      feels stable rather than stuck?

## Notes

- **Later refinement (same change).** The panel is now **vertically centred** rather than stretched
  to the row, its padding was opened up, and the actions moved from the head to a pinned footer.
  The spec's `MODIFIED` deltas were updated to match rather than left describing the first attempt.

- **Verification.** 429 web tests, lint and typecheck pass. The layout itself was **not** verified
  in a browser: the dev session had expired and the app requires signing in, which is the user's
  action to take. 4.3, 4.4 and 5.5 are all waiting on that.
- **3.4** — the save-state live region had **no test at all** before this change, through three
  relocations of the control. It has one now (`EditResume.spec.tsx`), asserting the region exists
  in the panel and says what the control's accessible name says.
- **Open question settled provisionally:** the panel is 18.5rem. The template cards should be
  looked at before calling that final (`design.md`, Open Questions).
- **Open question still open:** whether save keeps its icon-only presentation in a panel head with
  room for a label. Unchanged for now, because `template-editing` requires icon-only and changing
  it is a requirement change rather than a styling one.
