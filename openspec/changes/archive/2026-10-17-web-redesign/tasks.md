# web-redesign — Tasks

## 1. Foundation (apps/web)

- [x] 1.1 `apps/web`: Tailwind v4 via `@tailwindcss/vite`; `@` alias in Vite and tsconfig; `cn()` in
      `src/lib/utils.ts`.
- [x] 1.2 `apps/web`: `shadcn init` with Base UI and apply preset `b3dQRyNXeb`; record the preset in
      `components.json` and `docs/design-system.md`.
- [x] 1.3 `apps/web`: dark variant on `[data-theme='dark']`, the preset's dark variables under it;
      keep `ui/theme.ts` and its boot snippet.
- [x] 1.4 `apps/web`: self-host Inter and Geist (`@fontsource-variable/*`); Tabler icons; Sonner.
- [x] 1.5 `apps/web`: add the shadcn components in the map (`design.md`); confirm the CSP needs no
      change.
- [x] 1.6 `apps/web`: render the editor and saved resume in every template before and after; scope
      preflight away from the builder only if a difference shows.

## 2. Shell (apps/web)

- [x] 2.1 `apps/web`: shadcn `Sidebar` — Tailor action, Job search, Workspace, Your career groups,
      collapsible to icons (state remembered), sheet on mobile; plan and account in the footer.
- [x] 2.2 `apps/web`: top bar and account menu (`DropdownMenu`); theme switch (`ToggleGroup`).
- [x] 2.3 `apps/web`: update `AppShell.spec.tsx`, `SidebarCollapse.spec.tsx`.

## 3. Screens (apps/web)

- [ ] 3.1 `apps/web`: auth screens.
- [ ] 3.2 `apps/web`: document library (cards, rows, menus, views, empty states).
- [ ] 3.3 `apps/web`: cover letters (library, composer, letter dialog — the letter sheet itself is
      the builder's).
- [ ] 3.4 `apps/web`: tailoring flow and interview dialog.
- [ ] 3.5 `apps/web`: career profile and saved resume / editor chrome (not the document).
- [ ] 3.6 `apps/web`: settings, preferences, delete-account.
- [ ] 3.7 `apps/web`: plans, upgrade, checkout, billing return; `OrderSummary` moved out of
      `@cvgs/ui-billing`.
- [ ] 3.8 `apps/web`: translation controls.
- [ ] 3.9 `apps/web`: applications board, cards and the add/edit `Sheet`; remove the interim
      `Drawer`.

## 4. Removal and checks

- [ ] 4.1 `apps/web`: delete `src/ui`, unused feature CSS, the `@cvgs/ui-tokens` import; delete
      `libs/ui-billing`; update `stylesheets.spec.ts`.
- [ ] 4.2 Screenshots of every screen in light and dark, desktop and phone.
- [ ] 4.3 `pnpm nx run-many -t test,typecheck,lint -p core api web`, `pnpm exec tsc -b
apps/web/tsconfig.spec.json`, `pnpm nx format:check`.
