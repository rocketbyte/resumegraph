## 1. Frame

- [x] 1.1 `Scene`: centred heading and lede, `narrow` / `medium` / `wide` widths
- [x] 1.2 `TailorWizard`: four visible steps, header with name, "n of 4", bar and Close / Save and exit

## 2. Steps

- [x] 2.1 Your resume: grouped source list, full-width Continue
- [x] 2.2 The job: one box, Analyze my fit, Back link
- [x] 2.3 Your match: indeterminate wait; score, summary, Start the questions, See the details, Skip
      and write it now
- [x] 2.4 A question: count, question as heading, Where did you do this?, Your answer, I don't have
      this experience, Next question, Back
- [x] 2.5 Writing: the page and the phase list, no halo or keyword column
- [x] 2.6 Ready: resume beside the panel; Change template dialog; Download PDF

## 3. Run

- [x] 3.1 `useRun`: `skip()` and `writeNow()`

## 4. Copy and checks

- [x] 4.1 `messages/{en,es}.json`: new strings; generic answer placeholder; no "nothing invented"
- [x] 4.2 `TailorWizard.spec.tsx` follows the new flow; a test for skipping
- [x] 4.3 `pnpm nx run-many -t test,typecheck,lint -p web`, `tsc -b apps/web/tsconfig.spec.json`,
      `pnpm nx format:check`
- [ ] 4.4 Look at every step on the homelab stack
