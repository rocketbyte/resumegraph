# Design — editor-claims-the-sidebar

## D1. A claim, not a remembered state

The obvious implementation is to save the sidebar's value on entering the
editor and write it back on leaving. It is also the one that breaks, because
"on leaving" is not a single event: the candidate can navigate, use the back
button, sign out, reload, or close the tab. Every one of those either has to
restore the saved value or is a path where a temporary value has quietly become
permanent.

So the choice is never overwritten in the first place. There are two pieces of
state:

- `chosen` — what the candidate set with the toggle, persisted, owned by #49.
- `claimed` — a screen asking for the width, in memory, for as long as it is
  mounted.

and the sidebar shows `chosen || claimed`.

Every line of the requirement then falls out of that expression rather than
being implemented:

- Claiming while `chosen` is already `true` changes nothing on screen, so a
  candidate who collapsed the sidebar sees no movement entering the editor.
- Releasing returns to `chosen`, so "put it back only if it was open" is not a
  branch — it is what `false || chosen` evaluates to.
- There is no saved value to restore, so there is no exit path that can miss it.
  Closing the tab in the editor leaves storage holding what they chose.

## D2. Why the claim setter needs its own context

`SidebarCollapse.tsx` already carries the reason this flag is not state in
`AppShell`: the editor is a Craft.js document tree, a paginator and a résumé at
real size, `TemplateEditor` is memoised, and that memo only holds while every
prop it is handed is referentially stable. A re-render of the route that builds
those props costs the whole document.

The editor is also the screen that needs to claim the width. Reading the
existing context to do it would subscribe the route to a value that changes
every time the sidebar moves — the exact re-render the file was written to
avoid, reintroduced by the feature that most needs it not to happen.

So the setter is a separate context holding `{ setClaimed }`. `setClaimed` is
`useState`'s own setter, so the object is built once and never again: a screen
can claim the width and never re-render because of it. `useSidebarClaim` reads
only that context.

## D3. The toggle negates what is on screen

With two pieces of state the toggle has to decide which one it acts on, and
"negate `chosen`" is wrong. On the editor, `chosen` is `false` and `claimed` is
`true`: negating `chosen` would set it to `true` and the sidebar would stay
collapsed. The candidate would press Expand and watch nothing happen, on the
one screen where a claim is up.

So the toggle sets `chosen` to `!collapsed` — the negation of what they can
actually see — and clears the claim in the same act. Clearing it is not
tidiness: leaving it up would mean the shell kept overriding a decision the
candidate had just made on their own screen.

The consequence is the behaviour anyone would expect without being told:
expanding the sidebar inside the editor makes it their choice, so it is still
expanded when they leave.

## D4. Claim on the document, not on the route

The route has three terminal states besides the editor: still loading, failed to
load, and a run with no tailored résumé to edit. Claiming on mount moves the
shell for all of them, so a candidate who opened a resume that turns out to be
mid-interview watches the sidebar collapse to reveal a card telling them there
is nothing to edit.

The claim is therefore conditioned on `presented && base` — the document being
ready to render — which is the same condition the route uses to decide it is an
editor at all. It also means the sidebar closes into a screen that has finished
arriving rather than one still assembling itself.
