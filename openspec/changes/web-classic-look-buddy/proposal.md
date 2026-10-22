# web-classic-look-buddy

## Why

The owner prefers the product's established look — Plus Jakarta Sans, the azure accent, warm
neutrals, and the classic navigation rail with the brand in it — over the alternative palettes tried
on top of `web-redesign` (#123). The app also has no character: empty screens and long waits
(analysing a posting, writing a resume) show an icon or a spinner, with nothing that guides or
reassures the candidate.

## What Changes

- **Classic look kept**: the shadcn theme stays aliased to `@cvgs/ui-tokens` (as #123 committed it);
  no new palette or typeface. Plus Jakarta Sans remains the interface font.
- **Classic rail on the shadcn sidebar**: the rail is drawn as origin/main drew it — a surface card
  inset by `--app-frame`, `--sidebar-w` wide, the 38px brand mark beside "Resume Graph" at
  `--text-xl` bold, "Tailor to a job" as an accent pill with its soft glow, two uppercase groups
  with a rule between them, the accent-surface current row, the plan and the account as one card at
  the foot, and the collapse handle docked on the rail's edge. Built with the existing `Sidebar`
  component and token utilities; no hand-written shell markup returns.
- **Avo, the buddy**: an animated avocado (`components/buddy/Buddy.tsx`) that shows what the app is
  doing — `wave` on every empty state, `thinking` while a posting is analysed and the interview
  coach loads, `typing` while a resume is written, `working` while a resume is translated, with
  `celebrate` and `idle` available for success and quiet moments. Further scenes give screens their
  own Avo: `greeting`, `writing` (pencil and notepad), `hustle` (working hard) and `office` (at a
  desk); `EmptyState` takes a `mood`.
- **Avo is the interview coach**: the coach dialog's avatar, the brief's greeting (Avo introduces
  itself and how it will help), each question asked from Avo's speech bubble — Avo takes notes once
  an answer is under way — and Avo typing while the resume is written.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `design-system`: adds the buddy and its moods, and fixes the classic rail as the navigation's
  look.

## Non-goals

- New palettes, typefaces or radii; restyling the resume builder or the marketing site.
- Behaviour changes to navigation, collapse, or any flow.
- Animation libraries or image assets: the buddy is inline SVG with CSS keyframes.

## Impact

- **Code**: `apps/web/src/shell/Sidebar.tsx`, `SidebarCollapse.tsx` (rail width), `PlanChip.tsx`,
  `AppShell.tsx` (the floating opener is phone-only), `components/ui/sidebar.tsx` (floating radius),
  new `components/buddy/`, `ui/EmptyState.tsx`, `features/tailor/{TailorWorkspace,InterviewDialog}.tsx`,
  `routes/SavedResume.tsx`.
- **Bundle / performance**: one small component and stylesheet; no dependency, no request.
  Animations touch only `transform` and `opacity`; reduced motion freezes the pose.
- **Dependencies, adapters, ports**: none.
- **PII / cost**: none; no data, API or model calls change.
- **Order**: 131, after `developer-api-v1` (#130); builds on `web-redesign` (#123).
