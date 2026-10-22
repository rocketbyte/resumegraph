## 1. Classic look (apps/web)

- [x] 1.1 Keep the shadcn theme aliased to `@cvgs/ui-tokens` and Plus Jakarta Sans (no palette or font change) in `apps/web/src/theme.css` and `apps/web/index.html`
- [x] 1.2 Draw the rail as origin/main's on the shadcn `Sidebar` in `apps/web/src/shell/Sidebar.tsx`: inset card, brand, accent pill, groups and rule, accent-surface current row, plan-and-account card
- [x] 1.3 Size the rail from `--sidebar-w` and `--app-frame` in `apps/web/src/shell/SidebarCollapse.tsx`; floating radius from `--radius-2xl` in `components/ui/sidebar.tsx`
- [x] 1.4 Dock the collapse handle on the rail's edge; keep the floating opener for phones in `apps/web/src/shell/AppShell.tsx`; update `SidebarCollapse.spec.tsx`

## 2. Buddy (apps/web)

- [x] 2.1 `components/buddy/Buddy.tsx` and `buddy.css`: avocado SVG, moods idle/wave/thinking/typing/working/celebrate, reduced motion
- [x] 2.2 Wave on every empty state through `ui/EmptyState.tsx`
- [x] 2.4 Avo as the interview coach in `features/tailor/InterviewDialog.tsx`: header avatar, greeting on the brief (`coach_avo_hello`, en/es), questions in Avo's speech bubble, notes while answering, typing while writing
- [x] 2.3 Thinking and typing in `features/tailor/TailorWorkspace.tsx`; thinking in `InterviewDialog.tsx`; working while translating in `routes/SavedResume.tsx`

- [x] 2.5 More scenes: `greeting`, `writing`, `hustle` (working hard), `office`; `EmptyState` takes a `mood`, set per screen (tracker `office`, cover letters `writing`, first documents `greeting`, career profile `working`, no results `thinking`); coach uses `greeting`, `writing` and `hustle`

## 3. Checks

- [x] 3.1 Run `pnpm nx run-many -t test,typecheck,lint -p web`, `pnpm exec tsc -b apps/web/tsconfig.spec.json` and `pnpm nx format:check`
- [ ] 3.2 Look at the rail, an empty state and a tailoring run in light and dark, wide and phone, in a browser
