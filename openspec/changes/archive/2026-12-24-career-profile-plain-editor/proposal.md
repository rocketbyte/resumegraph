## Why

The career profile is the record every tailored resume is written from. It is never sent to
anyone, so its template and style are not the candidate's to choose, yet the screen showed the
full template and style panel beside it. That panel took a third of the width, suggested choices
that change nothing that matters, and held the screen's only actions.

## What Changes

- The career profile shows the record alone, at full width, with no template or style panel.
- A plain header holds the screen's title, its save status, **Add a resume** and **Save changes**.
- Adding a resume opens a dialog that can always be closed, its list of resumes scrolling inside
  it; the screen's notices show under the header rather than below the document.
- **Delete my career profile** is a quiet trash button in the header (it still asks to confirm), so
  the record runs to the bottom of the screen.
- `DocumentWorkbench` takes `rail={false}` for this; tailored resumes keep their panel.

## Impact

- Modifies `global-resume` (ADDED requirement below). Web only: `GlobalResume.tsx`,
  `DocumentWorkbench.tsx`, messages.
- No API, data model or PII change; nothing is deleted or retained differently.
