# web-coach-buddy

## Why

The buddy is the face of the app's coaching: it greets the candidate, asks the interview
questions, reads the posting and drafts with them. Two things drifted:

- **Which buddy.** The design-system spec names it as Avo, an animated avocado
  (`web-classic-look-buddy`), but `Buddy` has rendered the mole since `9a15710` without the spec
  changing. A career coach drawn as a person, Ari, was drawn as a candidate to replace both. The
  owner chose the avocado.
- **Where it shows.** It reached about twenty places: every empty list, the failure screen, the
  editor's translating overlay, a 30px avatar in the coach dialog's title, and a second copy
  beside the first on the analysis screen. The owner finds the app saturated with it. A character
  everywhere stops meaning "I'm helping you now".

## What Changes

- `Buddy` renders **Avo**, the avocado, with the same ten moods and shared props.
- **Ari**, a career coach drawn as a man (azure blazer, a violet tie in the `spark` colour, round
  glasses), is added as an alternate on the same canvas, moods and props. Like the mole, it is
  kept in the code and not shown.
- **The buddy only coaches.** It stays in the tailoring wizard (analysing, the coaching question,
  writing and done) and the interview coach (welcome, question, writing). It leaves:
  - every empty state, which shows its section's icon instead (`EmptyState` takes `icon`, not
    `mood`);
  - the tailoring failure screen;
  - the coach dialog's title, and the coach's loading and leaving views, where a spinner or
    nothing takes its place;
  - the editor's translating overlay, which shows a spinner;
  - the resume sheet's placeholder on the analysis screen, which already has a thinking buddy.
- `docs/design-system.md` names the three drawings, the one in use, and where the buddy belongs.

## Capabilities

### Modified Capabilities

- `design-system`: the buddy is Avo, and it is shown only where it coaches.

## Impact

- `apps/web/src/components/buddy/{Ari,Buddy}.tsx`, `apps/web/src/components/EmptyState.tsx` and
  its callers (`routes/{Resumes,CoverLetters,Applications,GlobalResume,Assessments}.tsx`),
  `features/tailor/InterviewDialog.tsx`, `features/tailor-wizard/{TailorWizard,AnalysisStep}.tsx`,
  `routes/SavedResume.tsx`, `docs/design-system.md`.
- No PII, data, API or model change. No new request or dependency: still inline SVG and CSS.
