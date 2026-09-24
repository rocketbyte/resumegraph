# review-on-saved-resume — Design

## Arrival

Both hosts of the interview navigate to `/resumes/:id` with router state `{ tailoredAt }`. The
saved-resume page reloads the run when that value changes, which covers the case of finishing a
follow-up interview while already on the page, and reads it as "arrived straight from an
interview" to open the callout once. Router state rather than a query flag: a reload or a shared
link should not re-announce the offer.

## The action

`AddToProfileAction` is a header button with a popover anchored beneath it:

- `offered` — explains the offer; "Add it" / "Not now". Opened automatically on arrival, and on
  demand by pressing the button; the dot shows until it has been opened or dismissed.
- `adding` — spinner, "Working out what's new…".
- `proposed` / `created` — the same two outcomes and links to `/global-resume` the card had.
- `quota` / `failed` — the same two messages, nothing changed.

Dismissed with Escape, an outside click, or "Not now". Shown only for a finished tailored resume;
a blank-page document has no run experience to add.

## Rejected

- **Toast.** It times out while the candidate is reading the resume, and the offer needs a
  decision, not a notice.
- **Keeping the side-panel card.** The side column reports how the resume was tailored; an action
  on the profile belongs with the page's other actions.
