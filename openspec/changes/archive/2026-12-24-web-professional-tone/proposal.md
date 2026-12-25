# web-professional-tone

## Why

Resume Graph handles a candidate's resume and job search, a task where people are anxious and
need to trust the tool with their personal data and their next job. The owner finds the app too
playful for that: the animated avocado (`web-coach-buddy`, #144) reads as a toy beside a resume,
and a handful of lines cheer the candidate on ("Legendary!", "You're on a roll") instead of
telling them where they stand. To earn trust and keep people using the app, it should look and
sound like a professional tool.

## What Changes

- **The buddy is removed.** Avo, the alternates (Ari, the mole), their shared props and the
  `buddy-*` keyframes are deleted. Each place that drew it shows something quieter, or nothing:
  - the wizard's analysis: the halo keeps a document-search icon at its centre;
  - the wizard's and the coach's writing views: the phase list, or a spinner, alone;
  - the coaching question (wizard and coach dialog): a plain card, no avatar or speech-bubble tail;
  - the coach's welcome: the heading leads, no greeting character;
  - the assessments "next up" card: the section's icon in a tile, a check when every skill is done;
  - an excellent assessment score: the score ring alone.
- **The voice is professional.** Copy speaks plainly about the candidate's progress, with no
  exclamation marks, slang or a first-person character. The cheerful lines are rewritten in
  English and Spanish (`asm_next_first_title`, `asm_next_title`, `asm_next_text`,
  `asm_all_done_title`, `asm_todo_empty`, the `asm_ms_*` milestone names, `coach_brief`,
  `coach_brief_for`, `coach_hello`, `coach_nudge_good`, `upnext_empty`).
- The marketing screenshot capture no longer hides a buddy; there is none to hide.
- `docs/design-system.md` drops "The buddy" and states the voice rule.

## Capabilities

### Modified Capabilities

- `design-system`: the buddy requirements are removed; progress is shown without a character,
  and the app's copy is professional.

## Impact

- Removes `apps/web/src/components/buddy/*`; edits `theme.css`,
  `features/tailor-wizard/{AnalysisStep,BuildingStep,CoachingStep}.tsx`,
  `features/tailor/InterviewDialog.tsx`, `features/assessments/AssessmentResults.tsx`,
  `routes/Assessments.tsx`, `components/EmptyState.tsx` (comment), `messages/{en,es}.json`,
  `tools/marketing-shots/capture.mjs`, `docs/design-system.md`.
- Supersedes the buddy requirements of `web-classic-look-buddy` (#131), `web-coach-buddy` (#144)
  and `marketing-site-refresh` (#150).
- No PII, data, API, model or dependency change. The web bundle shrinks (about 1,400 lines of SVG
  and its keyframes).
