# web-app-i18n — Tasks

## 1. Infrastructure

- [x] 1.1 `apps/web`: add `@inlang/paraglide-js` at an exact version; `project.inlang/settings.json`
      (`en` base, `es`; message-format plugin pinned) and `messages/{en,es}.json`; generated
      `src/paraglide` ignored by git, ESLint and Prettier.
- [x] 1.2 `apps/web`: `paraglideVitePlugin` in `vite.config.mts` with the strategy order
      `globalVariable`, `custom-device`, `preferredLanguage`, `baseLocale`.
- [x] 1.3 `apps/web`: `i18n-compile` Nx target (settings + catalogs as inputs, `src/paraglide` as
      output, cached), a dependency of `build`, `serve`, `test`, `typecheck` and `lint` alongside
      their inferred dependencies.
- [x] 1.4 `libs/core`: `LocaleSchema = z.enum(['en', 'es'])`; optional `UserProfile.locale` and
      `UpdateProfileRequest.locale`.
- [x] 1.5 `apps/api`: `PATCH /me` saves `locale`; specs for saving it and rejecting an unsupported
      code.
- [x] 1.6 `apps/web/src/i18n`: guarded `custom-device` strategy, `useLocale`, `changeLocale`,
      `adoptAccountLocale`, in-place re-render from `AppRoot`, `<html lang>` before first render; the unsaved-locale
      store.
- [x] 1.7 `apps/web/src/i18n`: cached `Intl` formatters (`formatDate`, `formatNumber`,
      `formatCurrency`) and relative time; the `rich` helper for markup inside sentences.
- [x] 1.8 `apps/web/src/i18n/core-text.ts`: lookups for plan lines and taglines, credits, billing
      terms, purchases, money, template descriptions and screener lines, themes, densities, inks and
      knowledge-base tips.
- [x] 1.9 Test setup pins English before each test.

## 2. Migrate the app

- [x] 2.1 Shell, sidebar, account menu, plan chip, UI primitives, crash screen.
- [x] 2.2 Sign-in: forms, value panel, auth error messages, language switch.
- [x] 2.3 Documents library, cards, rows, menus, dialogs, resume view and builder, intake.
- [x] 2.4 Saved resume, editor route, career profile route and the profile feature.
- [x] 2.5 Tailor workspace and the interview coach.
- [x] 2.6 Editor chrome in the app: style rail, template chooser, controls, download menu, export
      errors.
- [x] 2.7 Cover letters.
- [x] 2.8 Plans, upgrade, checkout (with PayPal's locale), billing return, billing notices and
      usage gate.
- [x] 2.9 `libs/ui-billing`: optional `labels` on `OrderSummary` with English defaults; the app
      passes `orderSummaryLabels()`.
- [x] 2.10 Settings: Language section; saves to the account and says so when it could not.
- [x] 2.11 Run failures show a translated message, never transport text.

## 3. Checks

- [x] 3.1 Catalog spec: locales match `LocaleSchema`; same keys; no empty message; no foreign
      placeholder; plural in both or neither.
- [x] 3.2 Core-text spec: English equals core's text, and Spanish exists, for plans, templates,
      themes, densities, inks and knowledge-base tips.
- [x] 3.3 Specs for switching in Settings (applies, saves, reports a failed save), on the sign-in
      page (keeps typed input) and for account adoption.
- [x] 3.4 `pnpm nx run-many -t typecheck lint test` for `web`, `core`, `api`, `ui-billing` and
      `marketing`; `pnpm nx format:check`.
