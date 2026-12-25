# tailor-wizard-simple

## Why

The tailor wizard (#139, #140) works, but it asks a lot of a stressed job seeker: six named steps,
a scanned resume beside a three-lane requirements board, a template strip above a full-width page,
and gradients, a liquid halo and confetti throughout. The owner wants it simple enough for anyone,
calm, and beautiful: less to read, one thing per screen, and nothing that makes the candidate think
about how the tool works. The questions step also had no way to say "I don't have this experience"
other than typing it, and its copy assumed a software job.

## What Changes

- **Four steps, not six**: Your resume · The job · A few questions · Ready. The analysis opens the
  questions step and the writing is a wait inside Ready; the header shows the step's name, "n of 4"
  and a four-part bar. Gradients, the liquid halo, the scanner and the confetti are removed.
- **One centred column per screen**: a large heading, one line under it, one white card, one
  full-width main button; other actions are quiet links under it.
- **Your resume**: the sources as one grouped list with an icon and a check on the selected one.
- **The job**: one box to paste into, then _Analyze my fit_.
- **Your match**: an indeterminate wait, then the score, one sentence and two lines ("n of m
  requirements are clearly on your resume", "n short questions can cover most of the rest · about n
  min"). _Start the questions_; _See the details_ opens the met / partly / missing lists;
  _Skip and write it now_ writes without answers.
- **A question**: "Question n of m", the question as the heading, then one card with
  **Where did you do this?** (the resume's jobs as tiles, and "Somewhere else" for work outside them)
  and **Your answer**. Two equal buttons: **I don't have this experience** skips the question;
  **Next question** (or _Write my resume_ on the last). _Back_ returns to the previous question.
- **Ready**: the resume beside a short panel: a check, "Your resume is ready", the match before and
  after, up to three changes, **Open my resume**, and _Download PDF_ · _Change template_ as links.
- Copy: the answer placeholder works for any field (not only software); "nothing invented" is
  removed from the wizard's copy.

## Capabilities

### Modified Capabilities

- `tailoring-ux`: the wizard's steps, the analysis, the questions (skip, where it happened) and the
  final step.

## Impact

- `apps/web/src/features/tailor-wizard/*` (Scene, TailorWizard, the six step components, ScoreDial;
  `Liquid.tsx` and `Ticker.tsx` removed if unused), `apps/web/src/hooks/useRun.ts` (`skip`,
  `writeNow`), `messages/{en,es}.json`, `TailorWizard.spec.tsx`.
- No API, data, model or dependency change: a skipped question is left out of the answers batch,
  which the endpoint already accepts; _Skip and write it now_ sends an empty batch. No new PII; the
  answers' retention is unchanged.
- `canvas-confetti` and `@paper-design/shaders-react` are removed: nothing else used them.
