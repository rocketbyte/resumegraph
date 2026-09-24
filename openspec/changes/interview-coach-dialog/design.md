# interview-coach-dialog — Design

## One component, two hosts

`InterviewDialog` renders from a `UseRun` and nothing else, so the tailoring page and the
library host the same thing:

- **Tailoring page** — owns the run already. The dialog opens when the phase reaches
  `interview` and closes itself on `review`, leaving the page's Review step as it was.
- **Anywhere else** — `InterviewLauncher` is a context provider in `AppShell` with its own
  `useRun`. `open(runId, onDone?)` calls `resume(runId)`; on `review` it closes and calls
  `onDone`, which defaults to navigating to `/resumes/:id`. The saved-resume page passes a
  reload instead, since it is already on that address.

The `/resumes/:id/interview` route stays and still resolves to the tailoring page, which now
opens the dialog, so bookmarks and existing links keep working.

## Steps inside the dialog

`brief → question(n) → writing`, plus `leaving` as an overlay state. The dialog is `wide` for
the briefing and questions (content-sized, grows with the answer box) and never needs `sheet`.

## Going back

`useRun.back()` moves the cursor down by one. Answers are already a record keyed by
requirement, so the card prefills from it and answering again overwrites the key. Nothing is
submitted until the last card, so the one-batch contract is unchanged.

## Motion

Reuses the composer's approach: the stage is keyed by step, slides 12px from the direction of
travel over 200ms, the progress segment fills with a width transition, and the briefing's steps
stagger in. All of it is disabled under `prefers-reduced-motion`.

## Rejected

- **Keeping the transcript in the dialog.** It is what made the page long; the progress bar and
  Back make every earlier answer reachable without keeping them all on screen.
- **Navigating to the tailoring page from the library.** That is the behaviour being removed.
