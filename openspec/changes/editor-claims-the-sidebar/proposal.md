# editor-claims-the-sidebar

## Why

The editor is the one screen in the app that is short of width. It renders a
résumé at real size beside a control rail, and the sidebar takes 268px off the
front of that — on a 13-inch laptop the page ends up smaller than the paper it
represents, and the candidate's first act on arriving is to collapse the
sidebar by hand, every time.

The shell can already collapse (`shell-collapsible-sidebar`, #49). What it
cannot do is have a screen ask for the width and give it back, so the candidate
does that job manually in both directions — and the second half is the one they
forget. They collapse the sidebar for the editor and then navigate to a list
that has no use for a rail.

## What Changes

- **The editor collapses the sidebar while it is open.** The claim is made when
  the document is on the page, not when the route mounts: a route that is still
  loading may yet be the failure card or the "nothing to edit yet" card, and the
  shell moving for a screen that never becomes an editor is a flinch.

- **Leaving the editor restores what the candidate chose**, which is the point
  of the whole change. A sidebar they had open comes back open. One they had
  ALREADY collapsed stays collapsed — nothing is handed to them that they had
  given away.

- **The sidebar moves first, then the document re-fits.** Two things were
  wrong before: nothing told the editor its width had changed, so the document
  kept its old zoom in a wider canvas; and telling it immediately would have
  been worse, starting the page growing into a column that was itself still
  shrinking. The shell now announces the new room only once the sidebar has
  moved, two seconds later — one wait, which outlasts the sidebar's own 200ms
  transition many times over and so does two jobs at once: never measure a
  column that is still changing size, and leave a beat between the movements.
  The menu hides, the screen rests, then the résumé grows.

- **A claim is not a preference.** The candidate's choice is never overwritten,
  so nothing has to remember a "state before the editor" and there is no
  remembered state to go stale, be missed on an unexpected exit, or survive
  into the next session. What is stored on the device stays exactly what they
  chose with the toggle.

- **The candidate can overrule a claim**, and it sticks. Expanding the sidebar
  inside the editor is a choice, so it survives leaving the editor. This falls
  out of the model rather than being a special case: the toggle negates what is
  on screen and ends the claim.

## Non-goals

- **Not a second collapse mechanism.** No new attribute, no new stored key, no
  second width. The claim resolves into the flag `#49` already owns, so
  `data-sidebar` and every CSS consumer of `--sidebar-w` are untouched.

- **Not an account preference.** #49's reasoning is unchanged: the useful answer
  differs between a laptop and a desktop, so nothing here syncs.

- **Not applied to any other screen.** The saved-resume review, the interview
  and the tailoring flow keep the sidebar. Width is only worth taking on a
  screen that renders a document at real size, and a claim on every screen is
  just a collapsed sidebar with extra steps.

- **Not a narrow-viewport change.** Below the drawer breakpoint the sidebar is
  already off-canvas, which is the small-screen answer; the flag is ignored
  there, as it already is.

## Impact

- **PII: none.** No personal data is read, stored or transmitted. The claim is
  a boolean held in memory for the life of a screen.

- **Cost: zero.** No request, no model call, no stored write — a claim is
  deliberately the one part of this flag that is NOT persisted.

- **No new coupling across the boundary.** The new room is announced as a
  `resize`, which `useFitZoom` and the paginator already listen for, rather than
  as a prop threaded from the shell through the workbench and the editor to the
  paged sheet. `scope:templates` learns nothing about a sidebar it must not know
  exists, and the memoised editor gains no prop — which is the one change that
  re-renders the whole document.

- **Performance:** the claim setter lives in a second context whose value never
  changes identity, so the editor claims the width without subscribing to it.
  This is the constraint `SidebarCollapse.tsx` already documents — the route
  that builds the editor's props must not re-render when the sidebar moves, or
  `TemplateEditor`'s memo breaks and the whole document re-renders.

- **Owner:** `app-shell`. This ADDs one requirement; the collapse behaviour
  itself remains owned by `shell-collapsible-sidebar` (#49) and is not modified.
