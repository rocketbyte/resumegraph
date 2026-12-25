# review-on-saved-resume

## Why

A finished tailoring ends on a review drawn inside the tailoring page — a second rendering of the
same resume, score and audit that the saved-resume page already shows, in a different layout and
without the chosen template. Two pages answering "how did this resume turn out?" drift, and only
one of them is the page the candidate returns to from the library.

The offer to keep the experience on the career profile lives only on that in-flow review, so a
candidate who comes back to the resume later is never offered it again.

## What Changes

- **Finishing the interview opens the saved resume** (`/resumes/:id`), whether it was answered on
  the tailoring page or continued over another page. The in-flow review step is removed.
- **The saved-resume page is the review**: the document in its template, the match before and
  after with the gain, requirements evidenced, key improvements and what is still not evidenced —
  unchanged, since it already reads all of it from the run.
- **"Add to profile" joins the page's actions** for a finished tailored resume. Arriving straight
  from an interview, the button carries a small attention dot and a callout under it — keep this
  experience on your career profile — with "Add it" and "Not now". Adding runs the same metered
  ingestion as before and hands off to the career profile's merge review; nothing is written to
  the record from this page.
- **Removed**: the in-flow `ReviewStep`, `AddToRecordCard` (its logic moves into the new action),
  and the review/aside styles only they used.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `tailoring-ux`: the review is the saved-resume page; the flow ends by opening it.
- `resume-library`: a finished tailored resume offers adding its experience to the career profile.

## Impact

- `apps/web`: `TailorWorkspace` (navigates on completion), `InterviewLauncher` (always opens the
  resume), `SavedResume` (`AddToProfileAction`), deletions listed above.
- No API, schema, port or adapter changes. Ingestion stays owned by `profile-ingestion` (#41).
- **PII.** No new storage or transmission: the navigation carries only a timestamp in router state,
  never resume text, and the add action posts the run id exactly as the card did.
- **Zero LLM spend** added. Adding to the profile is the existing, separately metered ingestion,
  started only by the candidate.
