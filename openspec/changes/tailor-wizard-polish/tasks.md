## 1. Score

- [x] 1.1 libs/core: keywords count in `reportedMissing`; a closed requirement needs a keyword in the tailored text (`tailoredText`), applied by `scoreAfterTailoring` and `requirementOutcomes`
- [x] 1.2 libs/core: `run-summary` passes the tailored résumé's text; apps/api's `score` event uses the merged answers and the text
- [x] 1.3 Regression tests in `match-score.spec` (a keyword-only `still_missing` entry; a keyword absent from the page)

## 2. Roles for an upload

- [x] 2.1 libs/core: `GapReportSchema.roles` (`SourceRoleSchema`), `rolesAsGrounding`
- [x] 2.2 libs/agents: the gap analyst's prompt asks for the roles; the fake model's sample carries them
- [x] 2.3 apps/api: `runGrounding` for create-run questions, rewrite and follow-ups; route tests for the roles offered without a record

## 3. Wizard

- [x] 3.1 apps/web: `Liquid` (Paper mesh gradient, fallback, reduced motion), `ScoreDial`, `Ticker`; softer step variants
- [x] 3.2 Analysis: page and synced scanner, liquid orb, status line, score dial, lanes sized to content
- [x] 3.3 Coaching: no answered list, fixed answer box, poured progress
- [x] 3.4 Job: fixed posting box sized to the screen
- [x] 3.5 Building: full page on a halo, drafting, keywords, phases, assembly on the page
- [x] 3.6 Template: improvement dial and burst, template strip (`useOfferedTemplates`), what-changed dialog
- [x] 3.7 Copy in en and es; wizard tests pass; checked in the browser at 1440, 1280 and 390
