# template-i18n

## Why

`web-app-i18n` (#74) made the app speak Spanish and deliberately stopped at the edge of the
document: everything drawn by `libs/resume-templates` — the editor's rails, toolbars, the zoom
control, the "add from career profile" picker, field guidance, date warnings, and the section
headings a resume prints — is still English. A Spanish candidate therefore edits a Spanish app
around an English editor, and prints "Experience" on a Spanish resume.

The library is also headed for open source. Its text cannot be solved the way the app's was:
Paraglide is an app build step, and a library that needs its consumer's compiler, catalog or
locale store is not reusable. Its words have to ship with it, be replaceable by anyone with a
JSON file, and never be composed from English grammar at runtime — today the editor builds
`Add ${withArticle(noun)}` and pluralises by appending `s`, which no translation can fix.

## What Changes

- **A dependency-free i18n layer inside `libs/resume-templates`** (`src/i18n/`): JSON catalogs
  (`locales/en.json`, `locales/es.json`), a typed catalog shape derived from the English file,
  `{param}` interpolation, CLDR plurals through `Intl.PluralRules`, lists through
  `Intl.ListFormat`, and a `TemplateLocaleProvider`. No Paraglide, no i18next, no new dependency.
- **Two languages, kept apart.** The **editor language** (controls, accessible names, guidance,
  warnings) follows the surface that mounts the editor. The **document language** (what prints:
  default section headings, language levels, the document's accessible name) is a property of the
  document, so a Spanish candidate can write an English resume for an English job and the PDF
  matches the screen.
- **English fallback per message.** Without a provider everything is English, exactly as today —
  so the export renderer, tests and any third-party consumer work with zero setup. A consumer's
  catalog may be partial; each missing message falls back to English.
- **Adding a language is one JSON file.** A consumer passes `catalogs={{ fr: myFr }}`; the
  bundled `en` and `es` are defaults, not a closed list.
- **No composed English.** Nouns come from the catalog with their grammatical forms (`a`,
  `this`, plural, counted, title case) and every sentence is one message that places them;
  `withArticle` and the `s`-suffix pluralisers are deleted.
- **The presentation gains an optional `language`** (`ResumePresentation.language`, a
  `LocaleSchema` code). Absent means English, so every existing resume prints exactly as it did.
  A resume created in the app is saved with the app's language, and the editor's style rail gets
  a **Document language** control. The export renderer reads it from the stored presentation.
- **The app wires it:** the editor language follows the app's locale; the document language
  follows the presentation.
- **Catalog checks in CI:** `es` has every key and placeholder of `en`; no empty message; the
  English words for core-owned text (placeholders, collection nouns and section names, date
  warnings, language levels) equal core's own.

## Non-goals

- **Translating the candidate's text** or anything the model writes (see #74's open question 1).
- **Date formats inside a resume.** Dates are the candidate's data and print as written.
- **Changing `libs/core`'s English.** Core stays English; the library looks its text up by the
  stable keys core already has, the same rule #74 applied to the app.
- **Publishing the package.** This makes the library's text ready for it; packaging, licence and
  a registry release are a separate change.
- **More languages.** English and Spanish ship; the mechanism admits others.

## Capabilities

### New Capabilities

- `template-localization`: how the resume library chooses, resolves and falls back its words; the
  catalog format and its checks; the editor/document language split; the document language on the
  presentation and in the export.

### Modified Capabilities

None. `template-editing` and `template-rendering` behave the same in English; the new language
behaviour is stated once, in `template-localization`.

## Impact

- **Code:** `libs/resume-templates` (new `src/i18n/`; every string in `PagedSheet`, `rail/`,
  `collections/`, `nodes/`, `kit/`, `letter/`, the 17 templates, and `export/entry.tsx`);
  `libs/core` (`ResumePresentation.language`, `PutPresentationRequest.language`); `apps/web`
  (provider around the editor and previews, the Document language control, saving the language on
  a new resume); `apps/api` (`PUT /runs/:id/presentation` persists `language` — through the
  existing `RunStore`, owned by its original change; no new adapter).
- **Dependencies:** none.
- **Performance:** both catalogs are imported JSON (a few KB each) in the editor and export
  bundles; `build-export`'s bundle grows by the Spanish catalog.
- **Cost:** zero LLM spend.
- **PII:** none. A language code is a preference about a document, stored on its presentation and
  deleted with it.
- **Tests:** existing specs keep asserting English (the default). New specs: catalog parity and
  core parity, fallback, plurals, a Spanish document heading, and the export honouring
  `presentation.language`.
