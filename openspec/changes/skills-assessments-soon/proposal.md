# skills-assessments-soon

## Why

Many employers send an aptitude, technical or personality test before the interview. The owner
plans skills tests as a section of the app and wants it visible now. `4aac8cf` removed an inert
"Assessments" row on the grounds that "an announcement is not a destination". This change keeps
that principle by giving the announcement a real destination: a page that says what is coming.

## What Changes

- **Sidebar.** An Assessments row closes the Workspace group, after Career profile, marked with a
  "Soon" badge. Assistive technology hears "Assessments, Soon".
- **`/assessments`.** A page with the section's title, the same "Soon" badge and an empty state:
  skills tests (aptitude, technical, personality) are coming, so candidates can practice and see
  where they stand before the real one. It shows the section's icon.
- **Copy** in English and Spanish (`nav_assessments`, `nav_soon`, `assess_soon_title`,
  `assess_soon`).

## Capabilities

### New Capabilities

- `skills-assessments`: the Assessments section. Here it only announces itself; the change that
  builds the tests modifies this capability.

## Impact

- `apps/web/src/shell/Sidebar.tsx`, `apps/web/src/shell/AppShell.tsx`,
  `apps/web/src/routes/Assessments.tsx`, `apps/web/messages/{en,es}.json`.
- No API, data, PII or model call. The page collects nothing.
