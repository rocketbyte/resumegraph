# web-soft-look

## Why

`web-clean-calm` (#138) fixed an inconsistent palette by making every surface, fill and border one
neutral grey scale. The owner finds the result boring, but the grey is not the problem: a first
attempt tinted the greys blue, and the owner asked for the soft grey back. What reads as boring
is the style. Lines are hard, corners tight, motion snappy, content hugs the left of a wide
window, the type is plain, and the only colour is the accent on a button. The product's promise is a
resume without stress or effort, and the interface should feel that way.

## What Changes

- **Soft grey stays.** The neutrals, the ground and the selected surfaces keep #138's soft grey
  values.
- **Colour with a role.** A violet `spark` family (`--color-spark`, `-weak`, `-ink`) and an AI
  gradient from the accent blue to violet mark what the model does: the floating Tailor action
  and the avatar. The plan card's Upgrade is an accent-tinted button, not a grey ghost, and plan
  ticks are green ("included").
- **Soft lines.** The decorative hairline is lighter (`#ebebee`), and corners are rounder: 10px
  for rows and buttons, 14px for cards, 16px for panels. `--color-border-strong`, the boundary of
  a control, does not move.
- **Soft motion.** A gentler settling curve and a beat more time (160 / 240 / 360ms), and pages
  arrive on the same curve.
- **Centred content.** Every page sits in the same centred column, `--container-wide`
  (1400px), which is the width Applications uses. A narrower column was tried first, but it put
  other pages' titles and tools on different lines from Applications'.
- **Every page opens the same way**, as Applications does: `PAGE_HEAD` with the title and a
  one-line lede on the left and the screen's tools on the right, in the same centred column.
  Settings drops its narrower width so its left edge matches the others. Settings, Career
  profile, Assessments and the editor's empty state take the shared header, and the first three
  gain a lede (`settings_lede`, `career_lede`, `assess_lede`). Upgrade and Checkout are
  full-screen purchase flows without the rail and keep their own centred layout.
- **A soft, friendly face.** Nunito, with rounded stroke ends, replaces Figtree in the app and on
  the public resume page. (Inter was tried first; the owner found it "robotic".)
- **Appearance in one line.** In the account menu, Light, Dark and System are one segmented row
  of icons (sun, moon, screen) beside the "Appearance" label. Each keeps its name for assistive
  technology and as a tooltip.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `design-system`: soft grey with colour that carries a role, soft lines and motion, centred
  pages, Nunito, the appearance row.

## Impact

- `libs/ui-tokens/src/tokens.css` (spark tokens, border, radius, motion, font, light and dark),
  `apps/web/src/theme.css`, `apps/web/index.html`, `apps/web/src/share/main.tsx` (font),
  `apps/web/src/components/page.ts` and the editor and board pages (width),
  `routes/{Preferences,GlobalResume,Assessments,EditResume}.tsx` and `messages/{en,es}.json`
  (shared header and ledes),
  `apps/web/src/shell/{PlanChip,AccountMenu,TailorButton}.tsx`, `features/plans/planStyles.ts`.
- `apps/marketing` keeps its own fonts and palette; it shares `--ease-out` and `--dur-fast`, so
  its hovers move on the gentler curve too.
- No PII, data, API or model-call change. The font still comes from Google Fonts, which the CSP
  already allows.

## Non-goals

- Re-tinting the neutrals in any hue.
- The resume templates (`@resumekit/react`): paper stays white, and documents keep their own
  fonts.
