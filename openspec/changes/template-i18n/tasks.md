# template-i18n — Tasks

## 1. The i18n module

- [x] 1.1 `libs/resume-templates/src/i18n/locales/{en,es}.json` — editor and document namespaces,
      nouns with their forms, section titles, core-owned text.
- [x] 1.2 `catalog.ts` (shape, deep-partial type, merge over English, bundled catalogs), `format.ts`
      (`format`, `plural`, `list`), `TemplateLocaleProvider`, `useEditorText` (with noun, guidance and section lookups),
      `useDocumentText`; exported from the package index.
- [x] 1.3 Specs: catalog parity (keys, empties, placeholders), core parity, fallback, plurals.

## 2. Migrate the library

- [x] 2.1 `PagedSheet` zoom control; `rail/` (entry actions, space handle, container rail).
- [x] 2.2 `collections/` (overlay, items, authored items, refusals, profile picker and action);
      delete `withArticle` and the `s`-suffix pluralisers.
- [x] 2.3 `nodes/` (bullets, link editor, custom sections, date warnings) and `kit/` (field
      guidance, language levels, described entries, contact fields).
- [x] 2.4 The 17 templates' section titles and the document's accessible name; the letter.
- [x] 2.5 `presentation-context` carries `language`; `TemplateDocument` and `export/entry.tsx` pass
      it.

## 3. Store the document language

- [x] 3.1 `libs/core`: `language: LocaleSchema.optional()` on `ResumePresentationSchema` and
      `PutPresentationRequestSchema`.
- [x] 3.2 `apps/api`: the presentation save stores `language`; the export cache key includes it;
      specs.

## 4. Wire the app

- [x] 4.1 `TemplateLocaleProvider` with the app's locale around the editor and previews.
- [x] 4.2 `useDesignerState`: load and save `language` (the app's locale for a new résumé, English
      for a stored one without it); the Document language control in the style rail.
- [x] 4.3 `apps/web` catalog: the control's words.

## 5. Verify

- [x] 5.1 `nx run-many -t test,lint,typecheck` for `resume-templates`, `core`, `api`, `web`;
      `build-export` builds; `nx format:check`.
