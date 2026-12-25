# library-density

## Why

The library shows about five documents per screen. Each card is roughly 540px tall and carries
three facts: a title, a date, and a status. Most of the card is a template miniature that, at that
size, is a white page with a few grey lines, so every card looks like its neighbours. The title,
which is what a candidate is looking for, sits at the bottom. "Ready" repeats on nearly every card,
and a document named after its date prints the date twice. Nothing groups the grid, so a library of
thirty documents is one uniform wall.

## What Changes

- **A list view** beside the grid: one row per document with its title, the job it was written for,
  its match, any status that needs attention, its date, and its actions. A toggle switches between
  the views, and the choice is remembered on the device. With no remembered choice, a library of
  more than eight documents opens as a list.
- **Compact grid cards.** The miniature is cropped to the top of the page, the part that has
  content, which roughly halves the card's height. The status appears only when it asks for
  something (not for "Ready"), and the date is not repeated when the title already carries it.
- **Groups by date** in both views: Today, This week, This month, Earlier. A group with no
  documents is not shown.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `resume-library`: the library can be viewed as a list, and it is grouped by date.

## Impact

- `apps/web` only: `Resumes`, `DocumentCard`, a new `DocumentRow`, the shared quick action, the
  grouping helper, and the library styles.
- No API change, no PII, and **zero LLM spend**.
