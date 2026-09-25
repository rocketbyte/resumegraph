# web-app-i18n

## Why

The commercial site already speaks Spanish (`marketing-spanish-locale`, #61), and a
Spanish-first candidate who follows its call to action lands in an application that
speaks only English — at the exact moment they are deciding whether to trust it with
their career. Every string in `apps/web` was a literal, so there was no way to add a
language short of forking the UI. Adding the mechanism now, while the surface is ~130
components rather than twice that, is the cheapest it will ever be.

## What Changes

- **A compiler-based i18n layer, using Paraglide JS 2** (`@inlang/paraglide-js`).
  Messages are JSON catalogs compiled at build time into one typed, tree-shakable function
  per message. No runtime dictionary, no provider, no Babel pass, and a missing message or
  a wrong parameter is a **type error**, not a blank label in production.
- **The catalog lives in `apps/web`** (`apps/web/messages/{en,es}.json`, inlang project in
  `apps/web/project.inlang`). The app is the only project whose text is translated in this
  change, so no shared library is introduced.
- **Every piece of text a candidate reads in the app is covered:** navigation, screens,
  dialogs, buttons, empty states, errors, toasts, accessible names, titles and tooltips;
  the editor's own controls (the style rail, template chooser, download menu); the
  interview coach; checkout, plans and billing; and text owned by `libs/core` that the app
  shows (plan feature lines and taglines, template descriptions and screener notes, base
  themes, spacing and ink names, the knowledge-base tips shown in the interview).
- **The checkout order summary** (`libs/ui-billing`) takes its words as an optional
  `labels` prop with English defaults. The library stays free of any catalog; the app
  passes its translated words.
- **English (base) and Spanish ship.** Spanish is neutral Latin American in the `tú`
  register, matching the marketing site.
- **Instant switching, no reload.** Choosing a language re-renders the app in place; the
  address and loaded data survive.
- **Locale resolution:** this session's choice, else the choice remembered on this device,
  else the browser's languages, else English. The account's saved language is adopted
  once per session when the profile loads, and a choice made before signing in is saved
  to the account.
- **A Language control in Settings**, and a quiet language switch on the sign-in page,
  where Settings is out of reach.
- **Dates, numbers, currency, relative time and plurals format in the active locale**
  through the platform's `Intl` APIs, behind one cached formatter module.
- **`UserProfile` gains an optional `locale`**, writable through `PATCH /me`.
- **Raw transport errors are no longer shown.** A failed run shows a translated, friendly
  message instead of `stream failed: 502`.
- **Catalog checks in CI:** the same keys in every language, no empty message, no
  placeholder the English message is not given, and every core-owned line the app shows
  has a translation whose English is core's own words.

## Non-goals

- **The résumé templates.** What the templates print and the editing layer drawn inside
  them (`libs/resume-templates`: section headings, field placeholders, the "add from
  career profile" picker, date-order warnings) stay English. Templates are a separate
  surface with their own contract, and a document's language is not the app's.
- **The language of text the model writes.** Interview questions, requirement summaries,
  the changes list, the tailored résumé and cover letters are generated in English. A
  Spanish app shows those generated passages in English until a later change.
- **No translation of the candidate's own text.**
- **No locale in the URL** (the app is authenticated and not indexed), **no server-side
  negotiation**, and **no API translation** — the API speaks codes.
- **No per-locale build.** With two languages, both catalogs ship in one bundle so the
  switch is instant; a per-locale asset tree is revisited if the language count grows.
- **No merger with the marketing site's copy tables.** `apps/marketing` is unchanged.
- **No translated plan names.** "Free", "Starter", "Pro" and "On demand" stay as they are,
  matching the marketing site and the invoice. The brand name is not translated.

## Capabilities

### New Capabilities

- `app-localization`: how the app chooses, applies, persists and formats in a language —
  the supported locales, resolution and switching, `<html lang>`, the catalog and its
  checks, core-owned text in the UI, and locale-aware formatting.

### Modified Capabilities

- `user-profile`: the profile schema gains an optional `locale`, and the owner's profile
  update accepts it alongside the display names.
- `user-preferences`: the Settings screen gains a Language control.

## Impact

- **Nx:** an `i18n-compile` target on `apps/web` (inputs: `project.inlang/settings.json`,
  `messages/*.json`; output: `src/paraglide`, cached) runs before the app's `build`,
  `serve`, `test`, `typecheck` and `lint`, alongside their inferred dependencies. No new
  project and no new module boundary.
- **Code:** `apps/web` (Vite plugin, `src/i18n/` — locale store, formatters, `rich`
  helper, core-text lookups — every component's strings, Settings, sign-in page, test
  setup, ESLint and Prettier ignore the generated `src/paraglide`); `libs/ui-billing`
  (optional `labels` prop on `OrderSummary`); `libs/core` (`LocaleSchema`,
  `UserProfile.locale`, `UpdateProfileRequest.locale`); `apps/api` (`PATCH /me` accepts
  `locale`; the profile stores persist it — no new adapter; `ProfileStore` stays owned by
  `auth-accounts` #7). `apps/marketing` and `libs/resume-templates` are untouched.
- **Dependencies:** `@inlang/paraglide-js` (exact version). The inlang message-format
  plugin is loaded from jsDelivr at a pinned version when the catalog compiles; the
  compiler caches it, and an unreachable CDN on a cold machine fails the compile loudly
  rather than silently (see design, Risks).
- **Performance:** messages are tree-shaken per route chunk; both languages of each used
  message ship. No runtime dictionary or provider.
- **Cost:** **zero LLM spend.** Translations are written into the repo.
- **PII:** **none.** A locale code is a preference, not personal data. It is stored on the
  account profile and on the device, is deleted with the account, and adds nothing to
  what traces or error reports carry.
- **Tests:** the test setup pins English before each test, so existing specs keep asserting
  English; new specs cover the catalog, core-text parity, the Settings and sign-in switches,
  and the account adoption.

## Open questions for the owner

1. **Generated text in the candidate's language.** Recommended as the next change:
   interview questions in the app language, and the tailored résumé and cover letter in
   a per-document language.
2. **Templates.** Printed section headings in the document's language would be a
   `template-rendering` change with its own contract.
3. **A native review of the Spanish.**
