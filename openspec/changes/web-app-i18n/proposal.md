# web-app-i18n

## Why

The commercial site already speaks Spanish (`marketing-spanish-locale`, #61), and a
Spanish-first candidate who follows its call to action lands in an application that
speaks only English — at the exact moment they are deciding whether to trust it with
their career. Every string in `apps/web`, in the résumé templates and in the shared
billing component is a literal, so there is no way to add a language short of forking
the UI. Adding the mechanism now, while the surface is ~130 components rather than
twice that, is the cheapest it will ever be.

## What Changes

- **A compiler-based i18n layer, using Paraglide JS 2** (`@inlang/paraglide-js`).
  Messages are JSON catalogs compiled at build time into one typed, tree-shakable function
  per message. No runtime dictionary, no provider, no Babel pass, and a missing message or
  a wrong parameter is a **type error**, not a blank label in production.
- **A new shared library, `libs/i18n`** (`@cvgs/i18n`, `scope:i18n`), owns the catalogs,
  the compiled messages, the locale matcher and the `Intl` formatters. Three projects
  render text — `apps/web`, `libs/resume-templates` and `libs/ui-billing` — and a
  library cannot import from an app, so the catalog cannot live in `apps/web`.
- **Every piece of text a candidate can see is covered:**
  - the app: navigation, screens, dialogs, buttons, empty states, errors, toasts,
    accessible names, titles, tooltips and the browser tab title;
  - the editor inside the templates: field placeholders ("Degree", "Company"),
    add/remove/reorder controls, overlay hints, date-order warnings, and every
    `aria-label`;
  - text defined in `libs/core` and shown in the UI: template names and descriptions,
    the knowledge-base rules shown beside the interview, date-issue messages, and the
    plan catalog's feature lines;
  - the checkout order summary in `libs/ui-billing`;
  - **the printed document's own words:** section headings ("Experience", "Education",
    "Skills"…), and the stored `Present` end-date token shown as the document
    language's word for it, in the preview and in the exported PDF. The stored value
    is never changed.
- **Two languages, one rule.** The **app language** is the candidate's. Each document
  gets its own **document language**, because a candidate may use the app in Spanish and
  apply for a job in English. **Anything that prints follows the document language;
  anything that only appears on screen follows the app language.** A new document starts
  in the app language, and the editor can change it per document.
- **English (base) and Spanish ship in this change.** The planned languages after them are
  **Mandarin Chinese (Simplified), Hindi, French, Portuguese and German**, each added later
  as a catalog plus a table entry, with no component change. The architecture is chosen
  and proven for all seven now.
- **One download per language, not seven.** The build emits one asset tree per app
  locale, and the page loads only the tree for its language. This is gated by a spike
  before any string is migrated (see design). Printed words are the exception: they are a
  few dozen terms, so every document language ships everywhere and any document can be
  shown or exported whatever the app language.
- **Scripts beyond Latin render well.** Chinese and Devanagari use the platform's fonts
  in the app, the export renderer is verified to have them, and layouts are checked
  against German-length and Hindi-length text.
- **Dates, numbers, currency, relative time and plurals format in the active locale**
  through the platform's `Intl` APIs, behind one cached formatter module.
- **Locale resolution without a flash of the wrong language:** the saved account
  preference, else the choice remembered on this device, else the browser's languages,
  else English — known before any application code loads, and set on `<html lang>`.
- **A Language control in Preferences** (app language), and **a Language control in the
  editor's document style** (document language).
- **`UserProfile` gains an optional `locale`**, writable through `PATCH /me`, and
  **`DocumentStyle` gains an optional `language`**.
- **The API keeps returning codes, never display text.** Where the app currently prints a
  raw `Error.message`, it maps the code to a message instead.
- **Catalog parity, coverage and bundle-budget checks** in CI, so a language cannot
  silently fall back to English, a new string cannot skip the catalog, and i18n cannot
  silently make the app heavier. Each of the three rendering projects gets Spanish
  rendering specs.

## Non-goals

- **The language of text the model writes.** Interview questions, requirement summaries,
  match explanations, the tailored résumé's content and cover letters are generated in
  English today. Generating them in the document or app language changes prompts, cost
  and output quality, and is its own change (see Open questions). Until then, a Spanish
  app shows those generated passages in English.
- **No translation of the candidate's own text.** What a candidate wrote stays as written,
  in any language.
- **No locale in the URL.** The app is authenticated and not indexed.
- **No server-side negotiation and no API translation.** The API speaks codes. The PDF
  renderer receives the document language as part of the document it already receives.
- **No merger with the marketing site's copy tables.** `apps/marketing` keeps its
  `SiteCopy` bundles and its single-script CSP rule. It may adopt `libs/i18n` later.
- **No runtime machine translation.** Spanish is written into the repo, in the same
  register as the marketing site (Latin American neutral, `tú`).
- **No translated plan names.** "Free", "Pro" and "On demand" stay as they are, matching
  the marketing site and the invoice.
- **No right-to-left language.** None is planned (Arabic was considered and dropped).
- **The five later languages' catalogs are not written here.** Each is a follow-up change
  containing its catalog, a native review, and a layout pass in that language.

## Capabilities

### New Capabilities

- `app-localization`: how the product chooses, applies, persists and formats in a
  language — the supported-locale table, app-language resolution, `<html lang>`, the
  shared catalogs and their parity and coverage, the screen/print language rule,
  locale-aware formatting, fonts, and the bundle budget.

### Modified Capabilities

- `user-profile`: the profile schema gains an optional `locale`, and the owner's profile
  update accepts it alongside the display names.
- `user-preferences`: the Preferences screen gains a Language control.
- `template-editing`: the document style gains an optional language, with a control in
  the editor.
- `template-rendering`: a template prints its fixed words in the document's language, in
  the preview and in the export alike.

## Impact

- **Nx:** a new library `libs/i18n` (`@cvgs/i18n`, tags `scope:i18n`, `type:lib`),
  scaffolded with the Nx generator. Module boundaries: `scope:web`, `scope:templates`
  and `scope:billing` may depend on `scope:i18n`; `scope:i18n` may depend
  only on `scope:core`. An `i18n:i18n-compile` target (catalogs + settings as inputs) runs
  before every dependent project's `build`, `build-export`, `test`, `typecheck` and
  `lint`.
- **Code:** `libs/i18n` (inlang project, `messages/`, git-ignored `src/paraglide/`,
  formatters, locale matcher, document terms); `apps/web` (Vite plugin with the per-locale
  build, the boot-script loader, every component's strings, Preferences, the editor's
  document-language control, test setup, ESLint); `libs/resume-templates` (editor chrome
  strings, printed terms by document language, the export bundle); `libs/ui-billing`
  (its strings); `libs/core` (`LocaleSchema`, `UserProfile.locale`,
  `UpdateProfileRequest.locale`, `DocumentStyle.language`, stable ids on the strings it
  exposes); `libs/ui-tokens` (`:lang()` font stacks); `apps/api` (`PATCH /me` accepts
  `locale`; the Firestore and in-memory profile stores persist it — no new adapter; the
  `ProfileStore` adapter stays owned by `auth-accounts` #7).
- **Export:** the renderer draws the document language from the presentation it already
  receives; no contract change beyond the optional style field. The Gotenberg image is
  checked for CJK and Devanagari fonts before those languages ship.
- **Dependencies:** `@inlang/paraglide-js` (exact version). No new ESLint plugin —
  `react/jsx-no-literals` ships with `eslint-plugin-react`, already installed.
- **Performance:** each route chunk carries only the messages it uses, in one app
  language. The printed terms for all languages add about 1–2 KB. A per-locale bundle
  budget must hold for every locale.
- **Cost:** **zero LLM spend.** Translations are written into the repo.
- **PII:** **none.** A locale code is a preference, not personal data. It is stored on the
  account profile and in the document's style, is deleted with them, and adds nothing to
  what traces or error reports carry.
- **Tests:** existing specs assert English text; the test setup pins the base locale in
  each project so they keep passing unchanged, and new specs cover Spanish rendering in
  the app, the templates and the billing summary.

## Open questions for the owner

1. **Generated text in the candidate's language.** Recommended as the next change after
   this one: interview questions in the app language, and the tailored résumé and cover
   letter in the document language.
2. **Which variants?** The design assumes Simplified Chinese (`zh-Hans`) and Brazilian
   Portuguese (`pt-BR`). Traditional Chinese or European Portuguese would each be another
   catalog.
3. **A native review of the Spanish**, and of each later language before it ships.
