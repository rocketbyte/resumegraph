# interview-coach-dialog

## Why

The interview is the one step the candidate does the work in, and it is laid out as a page: a
chat transcript that scrolls away from its own composer, a column of checkboxes under it, and
three side panels competing for the same glance. Nothing says what is about to happen, how
many questions there are, or what a good answer looks like until the candidate is already
typing. An unfinished interview picked up from the library also navigates away from where the
candidate was, onto the tailoring page, to answer questions that have nothing to do with it.

## What Changes

- **The interview becomes a dialog**, in the same soft, content-sized frame the cover-letter
  composer uses: it grows with what it holds, each step slides in from the direction of travel,
  and none of it moves for a reader who has asked for less motion.
- **A briefing opens it**, centred: the role and company, how many questions and how many are
  must-haves, the match before tailoring, and three numbered steps — read the requirement,
  answer with what you did and what it achieved, say where you did it — before a single
  "Start" button.
- **One question per card.** A segmented progress bar, the requirement the question closes and
  its priority, the question at reading size, an answer box that grows as it is typed into, and
  "Where did you do this?" as selectable role cards rather than a checkbox list. The two coaching
  rules the writer is held to stay one click away on every card.
- **Back is allowed.** The candidate can return to an answered question and change it; the
  answers are still posted as one batch after the last one. ⌘/Ctrl + Enter moves on.
- **Writing happens in the dialog**, then it closes onto the Review step, which is unchanged.
- **Leaving is safe and said.** Closing mid-way asks first, says that answers are only sent at
  the end and that the resume stays in the library as "Needs answers", and the page behind keeps
  a centred card to reopen the interview.
- **An unfinished interview opens over the current page** — the library card, the list row, the
  card menu and the saved-resume page all open the same dialog in place. Finishing it goes to the
  finished resume. `/resumes/:id/interview` still works for links already out there.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `tailoring-ux`: the interview is a dialog with a briefing, one question per card, and a way
  back; an unfinished interview is continued in place.

## Impact

- `apps/web`: `InterviewDialog` (replacing `InterviewPanel` and `InterviewAside`),
  `InterviewLauncher` (provider in `AppShell`), `useRun` gains `back`, and the four entry points
  that linked to `/resumes/:id/interview` now open the dialog.
- No API, schema or port changes. No adapter is added or changed.
- **PII.** Answers are held in component state exactly as before and sent in the same single
  request; nothing new is stored, logged or put in a URL. Going back re-shows the candidate's
  own answer from memory only. Retention and deletion are unchanged.
- **Zero LLM spend** — the questions are the run's static array; the dialog makes no model call.
