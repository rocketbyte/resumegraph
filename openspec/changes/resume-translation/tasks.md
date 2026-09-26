# Tasks — resume-translation

- [x] 1.1 (libs/core) `translation.ts`: languages, `translatableText`, `withTranslations`,
      translation memory, `currentLineage`, `languageStates`, request and response schemas.
- [x] 1.2 (libs/core) `asRunDocument` and `candidateOnlyEdits` (shared with `carryFromRecord`).
- [x] 1.3 (libs/core) `ResumeVersionStore` port; `content_language` on the run; `run.translate`
      failure process; `resume_versions` in the data inventory and the data export.
- [x] 1.4 (libs/core) The `translation` allowance: catalog, usage, reservation rule, usage view.
- [x] 2.1 (libs/agents) `resume_translator`, routed to `translatorModel` (extractor tier by
      default), with the item count verified and repaired.
- [x] 3.1 (apps/api) `GET /runs/:id/languages`, `POST /runs/:id/language`; the Firestore and
      in-memory version stores; the meter; deletion cascade and erasure; the export.
- [x] 4.1 (apps/web) `TranslationClient`, `useResumeTranslation`, and `TranslateMenu` on the
      preview, with a translating state on the page (EN and ES).
- [x] 5.1 Tests: `translation.spec.ts`, `translator.spec.ts`, `routes/translation.spec.ts`,
      `TranslateMenu.spec.tsx`, `SavedResume.translation.spec.tsx`.
- [x] 5.2 Docs: API README, `.env.deploy.example`, `docs/data-protection.md`, ROADMAP #100.
- [x] 5.3 `pnpm nx run-many -t test,typecheck,lint -p core agents api web marketing`,
      `tsc -b apps/web/tsconfig.spec.json`, `pnpm nx format:check`.
