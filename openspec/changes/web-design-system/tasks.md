# Tasks: web-design-system

## 1. Token layer (apps/web)

- [x] 1.1 `src/ui/tokens.css`: `:root` light semantic tokens + private palette scales; color,
      typography, spacing, radius, elevation, motion, layout tokens
- [x] 1.2 `[data-theme="dark"]` override block; `color-scheme: light dark`; base reset + base
      element styles (body bg/text, `:focus-visible` ring, selection)
- [ ] 1.3 Self-host the Inter subset (woff2) with `font-display: swap`; wire `--font-sans`
      — `--font-sans` wired with "Inter" first + a full system fallback stack (renders
      immediately, no blocking request). The actual Inter woff2 asset + `@font-face` is a
      binary drop-in left as the one open item (system fallback ships in the meantime).

## 2. Theme controller (apps/web)

- [x] 2.1 `src/ui/theme.ts`: `themeController` (`get/set/resolved/subscribe`), `localStorage`
      key `cvgs.theme`, `matchMedia` live tracking for "system"
- [x] 2.2 Pre-paint boot: inline snippet in `index.html` that sets `data-theme` before React
- [x] 2.3 `src/ui/ThemeToggle.tsx`: segmented Light/System/Dark bound to the controller

## 3. Primitives (apps/web)

- [x] 3.1 `Button` (variants primary/secondary/ghost/danger, sizes, loading, icon slots)
- [x] 3.2 `Input`, `Textarea`, `Field` (label/hint/error, `aria-invalid`/`aria-describedby`)
- [x] 3.3 `Card`, `Badge`, `Alert`, `Toast` region (`aria-live`), `Spinner` (`role=status`)
- [x] 3.4 `Dropzone` (drag/drop + click, keyboard-activatable, states), `Avatar`
- [x] 3.5 `Tabs` (roving tabindex, `role=tablist`), `Dialog` (focus trap, ESC/scrim close)
- [x] 3.6 `src/ui/index.ts` barrel; `cx` class-name helper

## 4. Re-skin the existing flow (apps/web)

- [x] 4.1 Re-skin `app/app.tsx` header (title + `ThemeToggle` + auth control) onto primitives
- [x] 4.2 Re-skin `IntakePanel`, `InterviewPanel`, `ResumeView` onto Card/Field/Button/Badge
- [x] 4.3 Trim `styles.css` to import `tokens.css` + minimal globals; delete superseded rules

## 5. Tests (apps/web)

- [x] 5.1 `themeController`: resolution order (choice > OS > light), persistence, system-live
      update, subscriber notification (mocked `localStorage`/`matchMedia`)
- [x] 5.2 Primitives: focus-visible present, disabled/loading behavior, `Dialog` focus trap +
      ESC close, `Dropzone` keyboard activation
- [x] 5.3 Re-skinned flow: existing `useRun`/SSE/app tests stay green (no behavior change)

## 6. Validate

- [x] 6.1 `nx run-many -t typecheck lint test build` green
- [x] 6.2 `openspec validate web-design-system --strict` passes
