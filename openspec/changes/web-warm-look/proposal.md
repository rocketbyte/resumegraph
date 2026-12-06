# web-warm-look

## Why

The owner finds the app sober: grey neutrals, a cold blue and one identical card repeated forty
times on Assessments. Text reads too large and buttons rigid, and Career profile sits in Workspace
beside the things it feeds. `web-soft-look` (#143) kept the neutrals grey and listed re-tinting them
as a non-goal; the owner has now asked for warmth and for the palette to be decided, so that
non-goal is withdrawn. The primary stays the product's blue.

## What Changes

- **Shared neutrals for the app.** The owner tried warm neutrals and dropped them for the grey scale in `tokens.css`, in light and dark, under the
  existing blue accent, every pairing re-measured. A terracotta primary was tried first; the owner
  chose to keep the blue.
- **A smaller type scale.** 13px small text, 15px body, 22px page titles. Text fields stay 16px on
  phones, where a smaller field makes the browser zoom in.
- **Plain, lively buttons.** Softer corners, flat fills, a springy hover and press, an arrow that
  moves; still under reduced motion.
- **Navigation by task.** Job search (Applications, Calendar), Workspace (Documents, Cover letters),
  and a new **Your career** group (Career profile, Assessments): the profile and the tests of it.
- **Assessments that invite the next step.** A Next up card where Avo coaches, a coloured tile per
  skill, milestones worked out from the scores already held, a quieter row button so the one solid
  button is the next test, and confetti on a strong result.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `design-system`: neutrals, type scale, radii, button motion.
- `app-shell`: three sidebar groups.
- `skills-assessments`: Next up, milestones.

## Impact

- New `libs/ui-tokens/src/app.css`, loaded after `tokens.css` by `apps/web` and `apps/extension`.
  `tokens.css` is unchanged, so `apps/marketing` keeps its surfaces and type.
- `apps/web`: `styles.css`, `theme.css`, `components/ui/{button,input,textarea}.tsx`,
  `components/page.ts`, `components/ScoreRing.tsx`, `shell/Sidebar.tsx`, `routes/Assessments.tsx`,
  `features/assessments/*`, `messages/{en,es}.json`.
- No PII, data, API or model-call change. Milestones are derived in the browser from the list the
  page already loads; nothing new is stored.

## Non-goals

- Changing the accent, the logo or the marketing site.
- Streaks, points or leaderboards. They need stored activity, and reported evidence on them is
  correlational and includes pressure and anxiety.
- Resume templates: paper stays white, and documents keep their own fonts.
