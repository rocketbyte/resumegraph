# Tasks: web-app-shell

## 1. Routing & auth gate (apps/web)

- [x] 1.1 Add `react-router-dom`; define routes `/`, `/resumes`, `/cover-letters`, `/preferences`
      + unknown→`/` redirect
- [x] 1.2 `app/AppRoot.tsx`: subscribe to `onAuthChange`; render `Spinner` (resolving) | `AuthPage`
      (signed-out) | `AppShell` (signed-in); 401 from client → back to entry
- [x] 1.3 `main.tsx`: mount `AppRoot`

## 2. API client reads (apps/web)

- [x] 2.1 `src/api.ts`: add `getMe()` and `getUsage()` typed over `@cvgs/core`, auth header attached

## 3. Shell chrome (apps/web)

- [x] 3.1 `shell/AppShell.tsx`: top bar + sidebar + routed outlet + responsive drawer
- [x] 3.2 `shell/Sidebar.tsx` (active state), `shell/TopBar.tsx` (brand + `ThemeToggle`)
- [x] 3.3 `shell/AccountMenu.tsx` (`Avatar` menu: email, Preferences, Sign out), `shell/PlanChip.tsx`

## 4. Sections (apps/web)

- [x] 4.1 `routes/Dashboard.tsx`: greeting, "Tailor a resume" CTA, plan/usage card (degrades on
      fetch failure), recent-activity empty state
- [x] 4.2 `routes/Preferences.tsx`: account, plan/usage, appearance (`ThemeToggle`), sign-out,
      danger-zone delete-account affordance (routes to #19 / "coming soon")
- [x] 4.3 `routes/Resumes.tsx` and `routes/CoverLetters.tsx`: branded empty-state placeholders

## 5. Tests (apps/web)

- [x] 5.1 `AppRoot` gate: resolving→spinner, signed-out→AuthPage, signed-in→shell, 401→entry
- [x] 5.2 Routing: sidebar selection renders section; unknown path redirects to Dashboard
- [x] 5.3 Dashboard degrades to placeholder + retry when usage fetch fails
- [x] 5.4 Preferences: appearance change calls the theme controller; sign-out ends session; delete
      affordance performs no deletion

## 6. Validate

- [x] 6.1 `nx run-many -t typecheck lint test build` green
- [x] 6.2 `openspec validate web-app-shell --strict` passes
