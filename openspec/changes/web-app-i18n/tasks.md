# web-app-i18n — Tasks

## 1. Decide, then build the infrastructure (no user-visible change)

- [ ] 1.1 `apps/web`: build `main` and record the gzip size of the entry chunk and of all
      JavaScript in `design.md` (the baseline the budget is measured against).
- [ ] 1.2 `apps/web`: **spike, on a throwaway branch** — Paraglide 2 (exact version) with
      `experimentalPerLocaleBuild`, a handful of messages in `en`/`es` used from
      `apps/web` and from `libs/resume-templates`, one lazy route, the Sentry plugin and
      the Nx build. Check every pass criterion in design decision 7, and record the
      result and the numbers under "Open Questions". **If it fails, amend this change to
      Lingui 6 before continuing.**
- [ ] 1.3 `libs/i18n`: scaffold with the Nx generator (`@nx/js:library`, Vitest, no
      bundler, tags `scope:i18n`, `type:lib`, import path `@cvgs/i18n`); add the chosen
      library at an exact version, `project.inlang/settings.json` (`en`, `es`), `messages/`
      and a git-ignored `src/paraglide/`.
- [ ] 1.4 Workspace: the `i18n-compile` target (catalogs + settings as inputs, cached);
      `^i18n-compile` in `build`, `build-export`, `test`, `typecheck` and `lint` of the
      dependents; module-boundary rules (`scope:web`, `scope:templates`, `scope:billing`
      → `scope:i18n`; `scope:i18n` → `scope:core` only, with the templates' banned
      imports). Verify a clean checkout type-checks.
- [ ] 1.5 `apps/web`: `paraglideVitePlugin` in `vite.config.mts` pointing at `libs/i18n`
      (per-locale build in `build` only); `tools/write-locale-loader.mjs` writing the
      locale → assets map and resolver into `dist/index.html`, run by `web:build`, with a
      spec against a sample manifest.
- [ ] 1.6 `libs/resume-templates`: `build-export` compiles messages in default mode,
      base locale only; confirm `dist-export/bundle.js` still renders.
- [ ] 1.7 `libs/core`: `LocaleSchema = z.enum(['en', 'es'])` and a `LOCALES` table
      (code, native name), exported from the index, with a spec.
- [ ] 1.8 `libs/i18n`: `match-locale.ts` (exact tag, then language subtag, `zh-TW`/`zh-HK`
      never matching `zh-Hans`) and its spec over the design's input table; `apps/web`
      generates the boot script's matcher from it and checks it against the same table.
- [ ] 1.9 `apps/web`: `src/i18n/locale.ts` — account adoption (write the device choice,
      reload at most once) and `<html lang>` in the boot script and in `main.tsx`.
- [ ] 1.10 `libs/i18n`: `format.ts` — memoised `formatDate`, `formatDateTime`,
      `formatNumber`, `formatCurrency`, `formatList`, `relativeTime`; Hindi pinned to
      Latin digits. Specs for `en`, `es` and (formatting only) `hi`, `zh-Hans` and `de`,
      including cache reuse. `apps/web` switches `relativeTime.ts` to it.
- [ ] 1.11 `libs/ui-tokens`: `:lang(zh-Hans)` and `:lang(hi)` font stacks (system faces
      first, no downloads) that also apply inside the sheet, Devanagari line height,
      `line-break: strict` for Chinese, `hyphens: auto` for app body text only.
- [ ] 1.12 `apps/web`, `libs/resume-templates`, `libs/ui-billing`: each `test-setup.ts`
      pins `en`; a shared `withLocale('es', …)` helper in `libs/i18n`.
- [ ] 1.13 `libs/i18n`: specs — catalog parity (keys, parameter names, non-empty, plural
      categories per `Intl.PluralRules`, with a temporary per-area allow-list) and
      locale table equals `LocaleSchema.options`.
- [ ] 1.14 `libs/i18n`: the pseudo-locale test build (`⟦…⟧`), and a shared
      `expectFullyLocalised(container)` assertion (text nodes, `placeholder`, `title`,
      `aria-label`), used by the coverage specs in later tasks.
- [ ] 1.15 `apps/web`: `tools/check-bundle-budget.mjs` — gzip entry and total **per
      locale tree** vs. baseline (+8 KB / +20 KB), no tree containing another locale's
      sample strings; wired as `web:bundle-budget` and added to CI after `web:build`.
- [ ] 1.16 `apps/web`, `libs/resume-templates`, `libs/ui-billing`: enable
      `react/jsx-no-literals` (`noStrings`, glyph allow-list) at `warn`.

## 2. Preferences in the domain (libs/core, apps/api)

- [ ] 2.1 `libs/core`: `UserProfile.locale` and `UpdateProfileRequest.locale` (both
      optional, `LocaleSchema`); specs for missing, valid and unsupported values.
- [ ] 2.2 `apps/api`: `PATCH /me` applies `locale` independently of the names (absent
      means unchanged); the Firestore and in-memory profile stores persist it; route specs
      for save, unchanged names and rejection.
- [ ] 2.3 `libs/core`: `DocumentStyle.language` (optional `LocaleSchema`, absent = `en`);
      specs for absent, valid and unsupported values; confirm the presentation endpoint
      rejects an unsupported value.
- [ ] 2.4 `apps/web`: `api.ts` passes `locale` through `updateMe`; the shell calls the
      account-adoption step when `getMe` resolves; a new document's style is created
      with `language` set to the app language.

## 3. Text owned by libs/core

- [ ] 3.1 `libs/i18n`: `core-text.ts` — exhaustive, typed lookups for template names and
      descriptions, knowledge-base rules, and date-issue kinds; `en` and `es` messages;
      a spec that every core id has a message.
- [ ] 3.2 `apps/web` + `libs/resume-templates`: replace direct uses of core's English
      (`TemplateRail`, `InterviewAside`, `ValuePanel`, `EditableText`'s date hint) with
      the lookups.
- [ ] 3.3 `libs/core` + `libs/i18n`: give each plan catalog feature line a stable id;
      messages keyed by it (plan names stay untranslated); the marketing site keeps
      reading core's English unchanged.

## 4. Printed words (libs/i18n, libs/resume-templates)

- [ ] 4.1 `libs/i18n`: `document-terms.ts` — `Record<Locale, DocumentTerms>` (section
      headings, `Present`, printed labels) with conventional ATS headings for `en` and
      `es`; parity spec over the table.
- [ ] 4.2 `libs/resume-templates`: `useDocumentTerms()` from the presentation's
      `style.language`; the sheet sets `lang`; Harvard and Executive draw their headings
      and `Present` from it.
- [ ] 4.3 `libs/resume-templates`: Cobalt and Meridian likewise; a spec that every
      template draws every heading from the table in `en` and `es`, and that an `en`
      document prints byte-for-byte what it did before.
- [ ] 4.4 `libs/resume-templates` + `apps/api`: export spec — a presentation with
      `language: "es"` prints Spanish headings through `dist-export/bundle.js`.

## 5. Migrate on-screen strings, area by area (English + Spanish in the same step)

Each task extracts every string in its scope into `en.json`, writes the Spanish in the
marketing site's register (Latin American neutral, `tú`), replaces literals with `m.*()`
calls, routes dates and numbers through `format.ts`, removes the area from the parity
allow-list, adds that area's `expectFullyLocalised` coverage spec, and checks the screens
at 360 px and at desktop width in both languages.

- [ ] 5.1 `libs/resume-templates`: `nodes/` and `fields/` — placeholders, empty-field
      hints, `aria-label`s.
- [ ] 5.2 `libs/resume-templates`: `collections/` — add/remove/reorder controls, entry
      overlay, custom-section controls; the four `templates/*/entries.tsx`
      placeholders; coverage spec with each template in the editor.
- [ ] 5.3 `apps/web`: `shell/` (sidebar, account menu, plan chip, drawer and rail
      toggles, screen actions) and `ui/` primitives' built-in labels; `documentTitle.ts`.
- [ ] 5.4 `apps/web`: `routes/Resumes.tsx`, `components/DocumentCard*`,
      `NewDocumentCard`, `RenameDialog`, `StartResumeDialog`, `TailorToJobDialog`;
      `documentStatus.ts`; plurals for counts.
- [ ] 5.5 `apps/web`: `features/tailor/` and `components/IntakePanel`,
      `InterviewPanel`, `InterviewAside`, `MatchScoreCard`, `JobPostingDialog`.
- [ ] 5.6 `apps/web`: `features/template/` — part 1: toolbar, download menu, export
      status, save state.
- [ ] 5.7 `apps/web`: `features/template/` — part 2: template rail, document style and
      formatting controls, spacing.
- [ ] 5.8 `apps/web`: `routes/SavedResume.tsx`, `routes/EditResume.tsx`,
      `components/ResumeView`, `ResumeBuilder`, `FloatingBack`; the PDF file name.
- [ ] 5.9 `apps/web`: `features/cover/` and `routes/CoverLetters.tsx`.
- [ ] 5.10 `apps/web`: `features/profile/` and `routes/GlobalResume.tsx`.
- [ ] 5.11 `apps/web`: `routes/Preferences.tsx`, `BillingSection.tsx`, `Plans.tsx`,
      `Upgrade.tsx`, `features/plans/`.
- [ ] 5.12 `apps/web` + `libs/ui-billing`: `routes/Checkout.tsx`, `BillingReturn.tsx`,
      `features/checkout/`, `OrderSummary`; prices through `formatCurrency`.
- [ ] 5.13 `apps/web`: `features/auth/`, `app/AppRoot.tsx`, the crash screen and loading
      labels.
- [ ] 5.14 `apps/web`: error presentation — map API codes and error classes to `error_*`
      messages in `AppRoot`, `useRun` and `CoverLetters`, with a generic fallback; specs
      for a known code and an unknown English message.

## 6. Language controls

- [ ] 6.1 `apps/web`: a Language segmented control in Preferences beside Appearance,
      options in their native names; saves to the account, then `setLocale` (reload); on
      a failed save, applies locally and shows the "not saved to your account" notice.
      Specs: selection applies and persists, native names in either locale, failed save.
- [ ] 6.2 `apps/web`: a document Language select in the editor's document style panel;
      re-renders the headings at once and saves with the style. Specs: change, save and
      reopen; an `es` app editing an `en` document.

## 7. Close-out

- [ ] 7.1 Spanish smoke specs: shell, Documents, Preferences, editor toolbar
      (`apps/web`); mixed app/document languages (`libs/resume-templates`); order
      summary (`libs/ui-billing`).
- [ ] 7.2 Flip `react/jsx-no-literals` to `error` in all three projects, delete the
      parity allow-list, run every coverage spec strictly, fix what remains.
- [ ] 7.3 `apps/web`: build, run `web:bundle-budget`, record the final per-locale numbers
      in `design.md`; if over budget, stop and fix the cause rather than widening the
      budget.
- [ ] 7.4 Run `pnpm nx run-many -t lint test typecheck build` for `core`, `i18n`, `api`,
      `ui-billing`, `resume-templates` and `web`, plus `resume-templates:build-export`;
      export a Spanish PDF through a local renderer; and do a manual pass in both
      languages on a phone-sized and a desktop viewport.

## 8. Follow-up changes (not part of this change)

- **Generated text in the candidate's language** — interview questions in the app
  language; the tailored résumé and cover letter in the document language. Recommended
  next.
- **One change per language**, in the owner's order: `zh-Hans`, `hi`, `fr`, `pt-BR`,
  `de`. Each adds the catalog, the document terms, the `LocaleSchema` and settings
  entries and the matcher rows; gets a native review, including ATS headings; does a
  layout pass on screen and on paper; verifies (and if needed adds) the export image's
  fonts; and passes the per-locale budget.
