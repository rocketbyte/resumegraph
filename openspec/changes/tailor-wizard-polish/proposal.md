## Why

The tailoring wizard (#139) works, but three things undercut it. Two are defects the candidate can
see: after the interview **every tailored résumé scores 100%**, whatever the writer flagged, and a
candidate tailoring an **uploaded résumé with no career record** is never asked where an answer
happened, so the writer can only use it in the summary. The third is the experience itself: the
waits show a small, truncated résumé and a blank card, the answer box slides down as answers pile
up, the posting box grows with the paste, and the last step leads with a column of prose instead of
the result — the improved match and the page.

## What Changes

- **An honest tailored score.** The writer lists what it could not ground in its own words
  ("Terraform — not tied to an employer"), which the score's match on the requirement id or full
  text almost never recognised, so every answered requirement counted as closed. A requirement now
  also counts as reported missing when an entry names one of its **keywords**, and an answered
  requirement counts as closed only when one of its keywords **appears in the tailored résumé**.
  The live `score` event and the derived score use the same answers and the same rule.
- **Roles for an uploaded résumé.** The gap analyst, which already reads the résumé, also lists the
  roles it holds (employer, title, dates, as written). A run with no career record offers those
  roles in the interview, and the writer's placement check and the record seeding use them as they
  use the record's. No new model call.
- **The wizard, finished.**
  - **Analysis:** the résumé is set on a full page sized to the screen, read by a scanner whose
    light inks exactly the lines it crosses. A larger buddy sits in a liquid orb, with a line
    saying what the analysis is doing, and the match score fills a dial.
  - **Coaching:** no growing list of answered requirements above the question, a fixed-size answer
    box, and progress that pours into each segment.
  - **Job:** the posting box keeps a fixed size that fits the free space on screen, and scrolls
    inside.
  - **Building:** the whole page, sized to the screen, on a liquid halo. It drafts itself in a
    résumé's shape while the posting's keywords drift in, beside a short list of what the writer is
    doing. The real résumé is then set on the same page.
  - **Template:** the improvement leads (a dial poured from the original score to the tailored one,
    with a small burst of colour when it rose), then the template strip, then the page. What
    changed is one click away.
  - **Throughout:** steps hand over with a soft blur and settle; the page background stays plain. Everything holds still for readers who prefer reduced motion.
- **Libraries, not machinery:** Paper's `@paper-design/shaders-react` (a GPU mesh gradient) for the
  liquid colour, and `canvas-confetti` for the one celebration. Both load only with the wizard.

## Capabilities

### New Capabilities

- None.

### Modified Capabilities

- `domain-model`: _Gap report schema_ carries the résumé's roles; _Post-tailoring match score is
  derived, not asked of a model_ matches keywords in `still_missing` and requires a closed
  requirement's keyword in the tailored text.
- `answer-attribution`: _The candidate states where an answered experience happened_ also offers
  the uploaded résumé's roles when there is no record.
- `tailoring-ux`: the Analysis, Building and Template requirements, and the motion requirement
  (blur on a step changing hands; decorative colour; reduced motion holds still).

## Impact

- **libs/core:** `GapReportSchema.roles` (defaulted empty, so stored reports parse unchanged),
  `rolesAsGrounding`, and the keyword rule in `match-score.ts` and `run-summary.ts`.
- **libs/agents:** the gap analyst's system prompt asks for the roles. This is a one-time cache
  miss: the prompt stays byte-stable afterwards. The canned model's sample gains roles.
- **apps/api:** `runGrounding` (record, else the analysed roles) for questions, rewrite and
  follow-ups; the `score` event uses the merged answers and the tailored text.
- **apps/web:** the wizard steps; `useOfferedTemplates` shared with the editor's rail; two
  dependencies.
- **Adapters:** no adapter changes. The Anthropic `LlmPort` adapter is untouched; only the gap
  analyst's schema and prompt gain a field.
- **PII:** the roles are employer names, titles and dates from the candidate's own résumé. They are
  stored on the run's gap report next to the résumé text the run already stores, are never sent to
  the client except as the interview's role choices, and are deleted with the run. The score reads
  the tailored résumé's text only to look for the posting's keywords, and only the number leaves
  the function.
- **Cost:** no added model call. The gap analyst writes a few more output tokens (the roles).
  Checking the live prompt with the real model needs approval, because it spends money.
