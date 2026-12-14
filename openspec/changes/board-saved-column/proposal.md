## Why

Since 9c60419 (2026-10-21) the board has run Applied → Closed, so the whole pipeline fits beside
the sidebar at 1440px; Saved lives only in the List view. That was a fair trade while Saved was a
rare stage. The Chrome extension (#171) changed it: **Save this job to my tracker** is now its main
action, and every job saved that way lands in Saved. A candidate who saves a job and opens
Applications sees the board, and the job they just saved is nowhere on it. It reads as a failure,
and nothing on the board says Saved exists.

The specification never dropped Saved (application-tracker: "one column per pipeline stage —
Saved, Applied, …"); the code did. This change brings Saved back, and keeps the board as calm and
as wide as the October change made it.

## What Changes

- **Saved is the board's first column**, before Applied. To keep the pipeline's width, **Closed
  folds to a slim strip** at the end on a wide board (its name and count; a click opens it, and a
  card can still be dropped on it) — the requirement already has Closed "collapsed by default".
  Seven full columns at 1440px left cards too narrow to read.
- **At most five saved cards show** (most recent activity first). With more, the column ends in
  **Show all N saved**, which opens the List view filtered to Saved — a long wishlist cannot take
  over the board.
- **An empty Saved column says what it is for**: "Jobs you save land here", with a link to the
  Chrome extension where it can be installed and is not yet.
- Dragging a card from Saved to Applied moves it like any other column; **Add** stays on Applied,
  where a new application starts. The header's active count still leaves Saved out.
- On a phone, Saved is the first stage in the stage strip.

## Impact

- Capability: `application-tracker` (ADDED: saved jobs open the board). It restores what the
  board requirement already lists (Saved among the columns) and bounds it. No API, data or adapter
  change: Saved is an existing stage.
- Code: `apps/web` board (`board.ts`, `ApplicationBoard.tsx`), messages (EN/ES).
- PII: none new; cards show what they show today.
