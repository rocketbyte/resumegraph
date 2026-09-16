## Context

Three projects render text a candidate reads:

- `apps/web` — a Vite 8 / React 19 SPA (TypeScript 6, `@vitejs/plugin-react` v6, which
  transforms with Oxc and no longer runs Babel). About 90 non-test components; a
  heuristic count of the JSX alone finds ~470 strings / ~14 KB of English, with more in
  object literals and `.ts` files. Routes are lazy-loaded chunks. It is served from
  Firebase Hosting with no Content-Security-Policy, and `index.html` already runs one
  inline pre-paint script (theme).
- `libs/resume-templates` (`scope:templates`) — the four templates and the editing layer
  drawn inside them: ~67 strings (placeholders, add/remove controls, overlay hints,
  accessible names) plus each template's printed section headings, hard-coded per
  template. It is built twice: into the web app, and by `build-export` into
  `dist-export/bundle.js`, which Gotenberg's Chromium loads to print the PDF.
- `libs/ui-billing` (`scope:billing`) — the checkout order summary, ~9 strings.

`libs/core` also owns text that the UI shows: template names and descriptions
(`template.ts`), the knowledge-base rules shown beside the interview and on the sign-in
page (`KNOWLEDGE_BASE`), date-issue messages (`DATE_ISSUE_MESSAGE`), and the plan
catalog's feature lines. The knowledge base is also rendered into the English `GUIDE` the
model reads, so its English text is not only display copy.

The stored résumé uses the literal token `Present` for a current role
(`resume.ts`); the date-order check parses it.

The marketing site solved two languages with typed copy tables and deliberately no i18n
runtime (#61). That does not carry over here: this surface has an order of magnitude
more strings, interpolation and plurals, three rendering projects, and seven languages
ahead.

**Target locales.** This change ships `en` (base) and `es`. The owner's roadmap adds
`zh-Hans` (Mandarin, Simplified), `hi` (Hindi), `fr`, `pt-BR` and `de`, each in its own
follow-up change. No right-to-left language is planned. Every decision below is made for
all seven.

Baseline to hold (from the last production build; re-measured in task 1.1 before any
change): entry chunk **135 KB gzip**, all JavaScript **272 KB gzip**.

## Goals / Non-Goals

**Goals:**

- Every string a candidate can read — in the app, in the editor inside the templates, in
  the billing summary, and on the printed page — is in the chosen language.
- Any of the seven languages is a catalog file plus a table entry; no component changes.
- A user downloads **one** app language, whichever it is and however many exist.
- A missing translation, a misspelled key, a missing parameter or a new unextracted
  string fails the build or CI, not the candidate's screen.
- No flash of the wrong language, no extra network round trip, and no measurable
  runtime cost on low-end phones.
- Chinese and Devanagari render correctly on screen and in the PDF, without the app
  downloading fonts.

**Non-Goals:** as in the proposal — the language of model-written text, translating the
candidate's own text, URL locales, API translation, merging with marketing's copy
tables, right-to-left layout, and the five later catalogs themselves.

## Decisions

### 1. Paraglide JS 2 as the i18n layer

Paraglide compiles `messages/<locale>.json` into an ES module exporting one function per
message (`m.save_button()`, `m.documents_count({ count })`). Components import the
functions they use; Rolldown drops the rest and places each message in the chunk of the
route that uses it.

Why it fits here specifically:

- **No Babel.** Its Vite plugin compiles catalogs; application code is plain TS. The
  toolchain stays Oxc-only, so dev start, HMR and builds keep their current speed.
- **Type-checked messages.** A message is a function with typed parameters — the same
  "one source of truth, types inferred" discipline the repo applies with Zod.
- **No React provider or context.** Nothing re-renders on a context change, and nothing
  has to be threaded into the templates, the export bundle or tests.
- **Framework-agnostic output.** The same compiled module serves the app, the templates
  inside the app, the export bundle, and the billing component.
- **A per-locale build for Vite 8** (decision 7): each locale's bundle contains only that
  locale's strings, compiled in, so the runtime does no lookup at all.
- Actively maintained (2.25.x, September 2026), MIT, Vite ≥ 5 and TS ≥ 5.6 peers.

Alternatives considered:

- **Lingui 6.** The strongest alternative, and **the fallback if the spike (decision 7)
  fails.** It has a ~2–3 KB runtime, ICU messages, and downloads only the active locale's
  catalog — a stable way to get one language per user. Against it: its macros need a
  Babel (or SWC) transform on Vite 8, reintroducing Babel into every source file's
  transform in two projects, and messages resolve from a runtime catalog by id, so a
  missing translation surfaces at runtime rather than in `tsc`.
- **react-i18next / i18next.** A runtime dictionary, a provider (awkward inside the
  export bundle), string keys that `tsc` checks only with extra declaration work, and the
  largest bundle of the three.
- **FormatJS / react-intl.** A provider plus a runtime ICU parser this app does not need
  when messages compile ahead of time.
- **Paraglide in its default mode.** Each used message ships in every locale. At seven —
  with Devanagari and CJK at three bytes per character — the estimate is roughly 0.5 MB
  raw / 100+ KB gzip across all chunks, about a third of the app. Allowed only while `en`
  and `es` are the only locales.
- **Passing strings into the libraries as props or context.** Keeps the libraries
  i18n-free, but about 80 labels would travel through props with no type link to the
  catalog and no tree shaking. It is the wrong trade once more than one library renders
  text.

### 2. A shared `libs/i18n` library

`libs/resume-templates` and `libs/ui-billing` render text and may not import an app, so
the catalog lives in a library all three can reach.

```
libs/i18n/                       @cvgs/i18n   tags: scope:i18n, type:lib
  project.inlang/settings.json   baseLocale en, locales [en, es]
  messages/en.json, es.json      flat snake_case keys, namespaced by area
  src/paraglide/                 generated, git-ignored
  src/index.ts                   re-exports m, getLocale, setLocale, locales
  src/format.ts                  cached Intl formatters (decision 8)
  src/match-locale.ts            browser-language matcher (decision 5)
  src/document-terms.ts          printed words by document language (decision 4)
  src/core-text.ts               messages for libs/core ids (decision 6)
```

- Scaffolded with the Nx generator (`@nx/js:library`, Vitest, no bundler; consumed from
  source through the workspace's `@cvgs/source` condition, like the other libs).
- Key namespaces: `shell_`, `docs_`, `tailor_`, `editor_`, `tpl_` (template chrome),
  `cover_`, `profile_`, `prefs_`, `billing_`, `auth_`, `error_`, `core_`.
- Boundaries: `scope:web`, `scope:templates` and `scope:billing` gain `scope:i18n`;
  `scope:i18n` may depend only on `scope:core`. `scope:i18n` bans the same framework
  imports as `scope:templates` (no Firebase, router, data client or model SDK).
- An `i18n-compile` target (`paraglide-js compile`, catalogs and settings as inputs,
  `src/paraglide` as output, cached) is a dependency (`^i18n-compile`) of `build`,
  `build-export`, `test`, `typecheck` and `lint` in the dependent projects. A clean
  checkout therefore type-checks, and Nx re-runs only what a catalog edit affects.

### 3. The locale table is a Zod enum in `libs/core`

`LocaleSchema = z.enum(['en', 'es'])` in `libs/core`, alongside a `LOCALES` table of
`{ code, nativeName }` (`English`, `Español`, later `中文（简体）`, `हिन्दी`, `Français`,
`Português (Brasil)`, `Deutsch`). It types `UserProfile.locale`,
`UpdateProfileRequest.locale` and `DocumentStyle.language`. A spec asserts that the
inlang `locales` equal `LocaleSchema.options`. A locale joins `LocaleSchema` only in the
change that ships its catalog **and** its document terms, so the API never accepts a
language the product cannot show or print.

### 4. Screen language and print language

Two independent values:

- **App language** — the candidate's, resolved per decision 5, used by everything that
  appears only on screen.
- **Document language** — `DocumentStyle.language`, per document, used by everything
  that is printed.

**The rule: if it can appear in the PDF, it follows the document language; if it cannot,
it follows the app language.** In the editor, a field placeholder ("Degree"), an
add-entry button, a date warning and an `aria-label` are app language. A section heading
and the `Present` token are document language, on screen and in the export alike, so the
preview never differs from the file.

- A new document's style takes `language` from the app language at creation. A stored
  document with no `language` is English, which is what every existing document is, so
  there is **no data migration**.
- The editor's document style panel gets a Language select (the same `LOCALES` table).
  Changing it re-renders the headings immediately and is saved with the rest of the
  style.
- **Printed words are not Paraglide messages.** The per-locale build compiles one
  language per bundle, but any document language must be printable from any app
  language. `document-terms.ts` is a typed table `Record<Locale, DocumentTerms>` of about
  25 terms per language (section headings, `Present`, contact labels a template prints).
  All languages ship in every build — a few KB at seven languages. Templates read it
  through a `useDocumentTerms()` hook that takes the language from the presentation they
  already receive.
- Headings use the **conventional ATS heading in that language** ("Experiencia
  laboral", "Formación", "Berufserfahrung"), not a literal translation, because
  recruiters and parsers look for those words. Each language's follow-up change has its
  table reviewed on that basis.
- `Present` stays `Present` in storage. Only its display is mapped. A candidate who types
  "Actualidad" gets exactly that printed. The date-order check still recognises only the
  stored token, and leaves anything else alone, as it already does.
- The export needs no contract change: `ExportPayload.presentation.style.language`
  already travels with the document.

### 5. App-language resolution, before anything loads

1. **Account preference.** After `GET /me` resolves, if `profile.locale` differs from
   the active locale, the app writes it to the device choice and reloads once. A returning
   user on the same device already agrees; a new device reloads once, before any user
   input.
2. **Device choice** (`localStorage`, key `PARAGLIDE_LOCALE`).
3. **Browser languages** (`navigator.languages`, in order), matched by `match-locale.ts`:
   exact tag first, then language subtag (`es-MX` → `es`, `pt-PT` → `pt-BR`,
   `zh-CN`/`zh-SG`/`zh` → `zh-Hans`). `zh-TW` and `zh-HK` do **not** match `zh-Hans`: a
   Traditional-script reader is better served by English than by the wrong script.
4. **English.**

Steps 2–4 run in the **inline boot script** in `index.html` (decision 7), because the
locale decides which bundle to load. The script's matcher is generated from
`match-locale.ts` at build time, so there is one implementation. The same script sets
`<html lang>`.

A cookie or URL strategy is not used: there is no server rendering to read a cookie, and
the URL is excluded by the proposal.

### 6. Text owned by `libs/core`

`libs/core` stays framework-free and English. The knowledge base must remain English for
the `GUIDE` the model reads. So the UI never prints core's English directly: it looks
the text up by the **stable id** core already exposes (rule id, template id, date-issue
kind, plan id and line), through typed functions in `core-text.ts`, for example
`templateDescription(id)` and `kbRuleText(ruleId)`. Each is an exhaustive `switch`, so a
new id without a message is a `tsc` error. Where core has no stable id today (plan
catalog lines), task 3.3 adds one. Core's English strings remain the source for the
model and for the marketing site.

### 7. One bundle per app locale, selected by the boot script — gated by a spike

**Mechanism.** `paraglideVitePlugin({ experimentalPerLocaleBuild: true })` (Vite 8+)
builds one independent Rolldown client graph per locale into
`dist/__paraglide/<locale-id>/` and writes `paraglide-vite-locales.json`, which lists each
locale's entry chunks and static imports. A post-build step
(`apps/web/tools/write-locale-loader.mjs`) reads that manifest and writes into
`dist/index.html` a small inline map `{ locale → { entry, css[], preload[] } }` plus the
resolver from decision 5. The script injects that locale's stylesheet, `modulepreload`
links and entry `<script type="module">`. Assets are content-hashed and cached
immutably: one HTML request, then the same number of asset requests as today.

Dev (`vite serve`) keeps the default single graph with all locales. Nothing about
per-locale builds affects HMR.

**The export bundle** (`libs/resume-templates:build-export`) is built in Paraglide's
default mode with the base locale only. It prints document terms (decision 4), which do
not depend on the app locale, and it shows no editor chrome.

**Why gated.** The option is marked experimental, and Paraglide leaves selecting a graph
to a framework integration, which a plain SPA does not have. Before any string is
migrated, **task 1.2 is a spike** on this repo's real build (Sentry plugin, lazy routes,
a library imported from source, the Nx build). It passes only if:

- the build emits one tree per locale, and each entry chunk contains only its own
  language's strings, including strings from `libs/resume-templates`;
- the generated loader boots each locale, lazy routes load from the same tree, and a
  reload after `setLocale` lands in the other tree;
- source maps upload per tree (or the Sentry release covers all trees);
- the build time increase is under 2× for two locales;
- Firebase Hosting serves the trees with the same caching headers as today.

**If the spike fails**, stop and switch this change to Lingui 6 (decision 1) before
extracting strings: `@rolldown/plugin-babel` restricted to files that import
`@lingui/*/macro`, `@lingui/vite-plugin` compiling catalogs from `libs/i18n`, and the
boot script preloading the active locale's catalog. Everything else stays the same.

**Budget, enforced by `web:bundle-budget` in CI, for EVERY locale's tree:** the entry
chunk may grow by at most **+8 KB gzip** and all JavaScript by at most **+20 KB gzip**
over the recorded baseline. The check also asserts that no tree contains another
locale's sample strings, and that adding a locale leaves the other trees' sizes
unchanged.

### 8. Formatting through one cached module

`libs/i18n/src/format.ts` exports `formatDate`, `formatDateTime`, `formatNumber`,
`formatCurrency`, `formatList` and `relativeTime`, each defaulting to `getLocale()`.
`Intl.*` constructors are expensive, so formatters are memoised per `(locale, options)`
key. Plurals and selects live in the catalogs, using Paraglide's
`Intl.PluralRules`-backed variants, so each language gets its own plural categories
(Hindi treats 0 as singular; Chinese carries only `other`). Hindi is pinned to Latin
digits (`-u-nu-latn`), so counts match the prices and the invoice. Prices keep USD and
change only their presentation.

Résumé dates are **not** routed through this module. They are document content in
`YYYY-MM` form, governed by the knowledge base, and stay exactly as written.

### 9. Scripts, fonts and text length

- **App, no new web fonts.** Plus Jakarta Sans covers the Latin languages. For `zh-Hans`
  and `hi`, `libs/ui-tokens` adds `:lang()` overrides that put system faces first —
  `PingFang SC`, `Microsoft YaHei`, `Noto Sans SC`; `Kohinoor Devanagari`, `Nirmala UI`,
  `Noto Sans Devanagari` — keeping Plus Jakarta Sans for embedded Latin.
- **Document.** The document typefaces are Latin system stacks. The same `:lang()`
  fallbacks apply inside the sheet, keyed on the sheet's own `lang` (the document
  language), so a Chinese résumé in an English app still gets Chinese fonts.
- **Export.** Gotenberg's Chromium can print only the fonts in its image. Each non-Latin
  language's follow-up change verifies a printed sample, and adds the Noto CJK or
  Devanagari package to the render image if one is missing. Spanish needs nothing.
- **Line height and breaking.** `:lang(hi)` raises line-height slightly for matras;
  `:lang(zh-Hans)` sets `line-break: strict`. `hyphens: auto` is enabled for app body
  text; it is not enabled on the document, because an ATS reads a hyphenated word as two.
- **Length.** German runs ~30% longer, and Hindi is often longer still. Chips, buttons,
  the rail, the editor's overlay controls and section headings must wrap rather than
  overflow. Each language's follow-up change does the layout pass in that language; this
  change does it for English and Spanish.
- **Emphasis.** Chinese has no true italic. Interface text is emphasised with weight.

### 10. Codes from the API, messages in the app

The API already answers with `error` codes. The three places that print a raw
`Error.message` (`AppRoot`, `useRun`, `CoverLetters`) map known codes and error classes
to `error_*` messages and fall back to a generic message. An unexpected English string
from a library never reaches the screen.

### 11. Proving coverage

- `react/jsx-no-literals` (`noStrings: true`, `ignoreProps: false`, glyph allow-list) in
  `apps/web`, `libs/resume-templates` and `libs/ui-billing`. It is `warn` during
  migration and `error` at the end.
- A **coverage spec per project** renders its main surfaces in a **pseudo-locale test
  build** (`en` messages wrapped as `⟦…⟧`, generated for tests only) and fails on any
  visible text node, `placeholder`, `title` or `aria-label` without the markers. This
  catches what the lint rule cannot: strings in object literals, `.ts` files and props
  built in code. The surfaces: the shell, Documents, the tailoring flow, the editor with
  each of the four templates, cover letters, the career profile, Preferences, plans,
  checkout, and auth.
- Printed terms are excluded from the pseudo-locale by construction (they come from
  `document-terms.ts`) and are covered by their own spec: every template renders every
  section heading from the table, in each document language.
- Sentences are never assembled from fragments, because word order differs across these
  languages. A sentence is one message with parameters.

### 12. Tests

- Each project's `test-setup.ts` pins `en`, so existing English assertions are
  unaffected and tests do not depend on the machine's language.
- **Catalog parity spec** (`libs/i18n`): every key in `en.json` exists in every locale,
  with the same parameter names and no empty values. Plural variant sets are checked
  against `Intl.PluralRules(locale).resolvedOptions().pluralCategories`. The same checks
  cover every `document-terms.ts` entry.
- **Locale table spec:** inlang `locales` equal `LocaleSchema.options`, and
  `document-terms.ts` has exactly those keys.
- **Core-text spec:** every knowledge-base rule, template, date-issue kind and plan line
  in `libs/core` has a message.
- **Matcher spec:** the design's input table (`es-MX`, `pt-PT`, `zh-CN`, `zh-TW`,
  `de-AT`, `hi-IN`, `ja`), including those whose locale is not shipped yet, which fall
  back to English. The generated boot script is checked against the same table.
- **Spanish specs** in each project: the shell, Documents, Preferences and the editor
  toolbar (`apps/web`); a template in an `es` app with an `en` document, and vice versa
  (`libs/resume-templates`); the order summary (`libs/ui-billing`).
- **Export spec:** a document with `language: "es"` exports with Spanish headings.
- **Loader spec:** given a sample `paraglide-vite-locales.json`, the post-build step
  writes a map with one entry per locale and a resolver that picks each one.

## Risks / Trade-offs

- [Per-locale build is experimental] → A spike gates the change before any migration,
  with explicit pass criteria and a named fallback (Lingui 6). Pin an exact Paraglide
  version, and upgrade it only with the loader spec green.
- [The loader is our own glue] → About 40 lines, generated from Paraglide's manifest,
  covered by a spec. Replace it if Paraglide ships an SPA integration.
- [Two language values confuse candidates] → The editor's Language select sits with the
  document style and is labelled as the document's language. A new document inherits
  the app language, so most candidates never touch it.
- [Model-written text stays English until the follow-up change] → Stated in the
  proposal. The follow-up change is recommended as the next change.
- [Build time grows with locales] → One graph per locale. Rolldown is fast, and Nx
  caches. Measured in the spike and again when each locale is added.
- [Export image lacks non-Latin fonts] → Verified per language before it ships. Adding a
  font package is an image change in that language's change.
- [Longer German/Hindi strings overflow compact UI or printed headings] → Wrapping-first
  CSS, and a layout pass per language on screen and on paper.
- [Reload on first visit from a new device] → One reload, only when the account and the
  device disagree, and before any user input.
- [Untranslated strings slipping in during a long migration] → The parity and
  pseudo-locale specs run from the first migrated folder. English is the fallback, so
  nothing blanks.
- [Test churn] → Pinning `en` keeps the existing spec files unchanged.
- [Translation quality across seven languages] → Written or reviewed by a native speaker
  per language, including ATS heading conventions, before that language ships.

## Migration Plan

1. Measure the baseline, then run the per-locale spike (task 1.2) and record the result
   here. Decide Paraglide or Lingui **before** anything else lands.
2. Scaffold `libs/i18n`, then land the infrastructure (boundaries, compile target,
   loader, table, formatters, matcher, fonts, test setup, parity and pseudo-locale specs)
   with **no user-visible change**.
3. Add `DocumentStyle.language`, the document terms and the templates' use of them, with
   English terms only visible, so the printed output is byte-for-byte unchanged.
4. Migrate folder by folder (templates' editor chrome → shell → documents → tailoring →
   editor → cover letters → career profile → preferences/billing → auth), adding Spanish
   in the same commit as the English extraction.
5. Add the app Language control, the profile field and the editor's document Language
   control once the shell, Documents and the editor are migrated.
6. Flip the lint rule to `error`, make the pseudo-locale specs strict, and record the
   final per-locale bundle numbers here.
7. Later changes, one per language: `zh-Hans`, `hi`, `fr`, `pt-BR`, `de`. Each adds its
   catalog, document terms, `LocaleSchema` and settings entries; gets a native review;
   does a layout pass on screen and on paper; verifies the export fonts; and passes the
   per-locale budget.

Rollback: the Language controls can be hidden and the boot script pinned to `en` with a
one-line change. The catalogs and call sites stay, and English output — on screen and on
paper — is byte-for-byte what it was.

## Open Questions

- Generated text in the candidate's language: recommended as the next change.
- Simplified Chinese and Brazilian Portuguese are assumed. Should Traditional Chinese or
  European Portuguese also be served, as additional catalogs?
- Does the marketing site's language choice carry into the app on first sign-in? The
  sites are on different origins, so it would need a `?lang=` hand-off on the call to
  action. This is left out and can be a small follow-up.
- Spike result: _to be recorded by task 1.2._
