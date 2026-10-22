# template-i18n — Design

## Context

`libs/resume-templates` draws the resume everywhere: the editor, the read-only previews, and the
headless renderer that prints the PDF (`export/entry.tsx`). Its text is of two different kinds:

| Kind         | Examples                                                                                               | Whose language     |
| ------------ | ------------------------------------------------------------------------------------------------------ | ------------------ |
| **Editor**   | rail and toolbar buttons, zoom control, the profile picker, field guidance, date warnings, link editor | the person editing |
| **Document** | default section headings ("Experience"), language levels ("Native"), the document's accessible name    | the resume         |

The app's catalog (#74) is compiled by Paraglide into `apps/web`. The library cannot use it: the
dependency would run the wrong way (`scope:templates` knows nothing of the app), the export bundle
has no app, and an open-source consumer has no inlang project.

## Decisions

### 1. The library owns a small, dependency-free i18n module

`src/i18n/` holds:

- `locales/en.json`, `locales/es.json` — the catalogs. Nested objects of strings; a plural is an
  object of CLDR categories (`{ "one": "…", "other": "…" }`).
- `catalog.ts` — `type TemplateCatalog = typeof en` (English **is** the schema, so a missing key in
  code is a type error), `type PartialCatalog` (deep partial), `resolveCatalog(partial)` (deep
  merge over English), `TEMPLATE_CATALOGS = { en, es }`.
- `format.ts` — `format(message, params)` replaces `{name}`; `plural(forms, count, locale)` picks
  through `Intl.PluralRules`; `list(items, locale)` joins through `Intl.ListFormat`.
- `TemplateLocaleProvider` and two hooks, `useEditorText()` and `useDocumentText()`.

**Rejected:** i18next/react-intl (a runtime dependency and a provider convention forced on every
consumer for ~150 strings); Paraglide in the library (a compile step for consumers, and a second
inlang project); ICU MessageFormat (a parser for a catalog that needs only interpolation, plurals
and lists). The format is deliberately the smallest one that is still correct.

### 2. Two languages, resolved separately

```tsx
<TemplateLocaleProvider locale="es" catalogs={{ fr }}>   // editor language + extra catalogs
  <TemplateDocument presentation={{ language: 'en', … }} /> // document language
</TemplateLocaleProvider>
```

- **Editor language** = the provider's `locale`. No provider → English.
- **Document language** = `presentation.language` read through the presentation context the
  document already has (`DocumentPresentationProvider`). Absent → English.
- Both resolve against the same catalog set: bundled `{ en, es }` plus the provider's `catalogs`.
  An unknown code resolves to English. Each catalog is merged over English once, memoised.

The document language rides the presentation rather than the provider because the export renderer
has only the stored presentation, and "screen equals paper" (#45) must hold.

### 3. Nouns carry their grammatical forms

The collection nouns come from `COLLECTIONS[...].noun` in core ("role", "skills group", "entry").
The catalog keys each noun by that stable English word and gives its forms:

```json
"role": { "one": "role", "a": "a role", "this": "this role", "title": "Role",
          "count": { "one": "{count} role", "other": "{count} roles" }, "other": "roles" }
```

Sentences place a form: `"moveUp": "Move {this} up"` / `"Subir {this}"` with `this` =
"este puesto" or "esta habilidad". This keeps one sentence per action (≈15) instead of one per action
per noun (≈200), and gives translators control of articles, gender and plurals. A noun the
catalog does not know (a third-party template's) falls back to English-shaped forms built from the
word itself, so it degrades rather than crashes.

### 4. Core-owned text is looked up by core's keys; core stays English

`PLACEHOLDERS`, `COLLECTIONS` nouns and labels, `DATE_ISSUE_MESSAGE` and the language levels are
English data in `libs/core` (framework-free, also read by the pipeline). The catalog mirrors them
under the same keys. A parity spec asserts the English catalog equals core's words, so a change in
core fails CI until the catalog follows — the rule #74 set for the app.

### 5. Template section titles are catalog keys

Templates print different default words for the same section ("Professional Summary",
"Key Achievements", "Technical Skills", "Interests"). The catalog has one key per distinct word
under `document.sections`, and each template names the key it prints. The candidate's own
heading still wins (`heading || title`).

### 6. The presentation stores the document language

`ResumePresentationSchema.language: LocaleSchema.optional()` and the same on
`PutPresentationRequestSchema`. Absent means English: every stored resume keeps printing what it
printed. The app writes the app's locale on a resume's first save and whenever the candidate uses
the Document language control. The API stores it with the rest of the presentation; the export
reads it from there with no new parameter.

## Risks

- **Forms that do not fit a language.** A language that inflects nouns by case could need more
  forms than `a`/`this`/`one`/`other`. The catalog is open (extra keys are ignored), and a message
  may avoid a form it cannot place. Acceptable for a library shipping `en` and `es`.
- **Default heading changes on language change.** Switching a resume's language changes every
  default heading at once — intended. A renamed heading is the candidate's text and does not move.
- **Drift between the catalog and core.** Caught by the parity spec.
