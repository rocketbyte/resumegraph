## Context

`apps/web` is a Vite 8 / React 19 SPA (TypeScript 6, `@vitejs/plugin-react` v6, which
transforms with Oxc and no longer runs Babel). About 130 non-test components carried their
text as literals, in JSX and in module-level constants (status labels, step lists, copy
tables). Routes are lazy-loaded chunks.

`libs/core` owns text the app shows: the plan catalog's feature lines and taglines,
template descriptions and "what a screener sees" lines, base themes, spacing and ink
names, and the knowledge-base rules, two of which the interview shows as tips. Core's
English is also read by the marketing site and, for the knowledge base, by the model — so
core stays English and is never forked.

`libs/ui-billing` (`scope:billing`) renders the checkout order summary and may not import
an app.

The marketing site solved two languages with typed copy tables and no runtime (#61). That
does not carry over: this surface has an order of magnitude more strings, interpolation,
plurals and rich text.

## Goals / Non-Goals

**Goals:**

- Every string a candidate reads in the app is in the chosen language (en, es).
- A missing message, a misspelled key or a missing parameter fails the type check; a key
  missing from one language fails CI.
- Switching language is instant, keeps the address and loaded data, and never reloads.
- No flash of the wrong language and no measurable runtime cost.

**Non-Goals:** as in the proposal — templates, model-written text, the candidate's own
text, URL locales, API translation, a per-locale build, marketing's copy tables.

## Decisions

### 1. Paraglide JS 2 over i18next, react-intl and Lingui

Paraglide compiles each message to a plain function, so an unused message is dead code,
there is no dictionary to download or parse, no React context to thread, and the call site
is type-checked (`m.plans_choose({ plan })`). i18next and react-intl carry a runtime
(~10–20 KB gzip), resolve strings by key at runtime, and type safety is bolted on. Lingui
compiles too but needs a Babel/SWC macro, which the Oxc-only toolchain does not run.

### 2. Default mode, both languages in one bundle

Paraglide can emit one asset tree per locale. With two languages the saving is a few KB,
and a per-locale tree makes a switch a reload. The default mode keeps both languages of
each used message in the chunk that uses it, and switching is `setLocale(l, { reload:
false })`. Revisit when the language count grows.

### 3. Catalog in `apps/web`

Only the app is translated, so the inlang project and catalogs sit in the app
(`apps/web/project.inlang`, `apps/web/messages/{en,es}.json`) and compile to the
git-ignored `apps/web/src/paraglide`. The Vite plugin compiles in dev and build; an Nx
target `i18n-compile` compiles for `typecheck`, `lint` and `test`, which do not run Vite.
Each target keeps its inferred `dependsOn` alongside `i18n-compile`.

### 4. Locale resolution and switching

Strategy order: `globalVariable` (this session), `custom-device`, `preferredLanguage`,
`baseLocale`.

- `custom-device` is a guarded `localStorage` read under `rg.locale`; only a switch or an
  adopted account language writes it. Paraglide's first `getLocale()` writes its resolved
  guess back through every strategy, which would mark a first-visit device as already
  knowing the account's language and paint the guess before the profile answers. Paraglide's
  built-in `localStorage` strategy touches storage unguarded, and storage throws in some
  private windows and with site data blocked — which would crash the app while choosing a
  language. A refusal here means nothing is remembered; the session still holds.
- `main.tsx` sets `<html lang>` before the first render, so screen readers and
  hyphenation are right from the first paint.
- **Switching** calls `setLocale(..., { reload: false })`, updates `<html lang>`, and
  notifies a tiny external store (`useSyncExternalStore`). `AppRoot` reads it, so the whole
  tree re-renders in place: no remount, so no screen loses its state or refetches its data.
  The one memoised component, the résumé editor, takes its words through
  `TemplateLocaleProvider`, whose context change reaches it.
- **The sign-in page** reads the locale with `useLocale()` too, so a half-typed email
  survives the switch.
- **The account.** When the profile loads, its `locale` is adopted once, unless the
  candidate chose a language this session — otherwise a profile read racing the save could
  flip the app back. A choice made before signing in is written to the account then.
- **A failed save** leaves the language applied on the device and records it in the same
  store; Settings says the account did not keep it. The flag lives outside React because
  the screen that asked can be gone before the save answers.

### 5. Messages that are not plain strings

- **Plurals** use the inlang v4 variant format (`count: plural`), so Spanish and English
  each get their own forms; a singular may omit the number ("la respuesta").
- **Rich text** (`<strong>` inside a sentence) uses `rich(message, nodes)`: the message is
  rendered with sentinel slots, split, and the nodes are placed back — the translator sees
  one sentence with `{plan}` in it, never markup.
- **Module-level constants** that held strings (step lists, status labels, format menus,
  copy tables) become message functions or getters, called at render, so they follow the
  locale.

### 6. Core-owned text: looked up, never forked

`src/i18n/core-text.ts` maps core's text to messages by the stable key core already has:
plan id and line position, credits, billing term, template id, theme/density/ink id,
knowledge-base rule id. Template "what a screener sees" lines have no key but their
English, so each message's English is its lookup key (read once with `{ locale: 'en' }`).
A spec holds every English message to core's own words and requires a Spanish line for
each, so a change in core that nobody translated fails CI. Anything unmatched passes
through in English rather than vanishing.

### 7. Shared billing component takes labels

`OrderSummary` gains an optional `labels` (words, and functions for the sentences and the
price format). English defaults keep any other caller unchanged; the app passes
`orderSummaryLabels()` built from its catalog and localized currency formatting.

### 8. Formatting

`src/i18n/format.ts` caches `Intl.DateTimeFormat`/`NumberFormat` per locale and options;
relative time uses a cached `RelativeTimeFormat`. Money is formatted by locale
(`$22.95` / `22,95 US$`). Résumé dates are data and are left as written.

### 9. Errors

The API returns codes; the app maps known reasons to messages. Transport failures in a run
("stream failed: 502") are developer text and are replaced by one translated message; only
refusals the app words itself are shown as they are.

### 10. PayPal

The PayPal SDK is loaded with `es_MX` or `en_US` to match the app language, so the payment
buttons agree with the page around them.

### Spanish style

Neutral Latin American, `tú`. Glossary: currículum, oferta, adaptar, carta de
presentación, plantilla, entrevista, perfil profesional, Configuración, Mejorar plan,
Iniciar/Cerrar sesión. Plan names and the brand are not translated.

## Risks / Trade-offs

- **The inlang plugin is fetched from jsDelivr at compile time.** It is pinned to an exact
  version and cached by the compiler, but a cold CI machine with no network access fails
  the compile. The failure is loud (the build stops), never a silently English app.
  Mitigation if it bites: vendor the plugin file into the repo and point `settings.json` at
  it.
- **The dev server's Vite plugin and the Nx target both write `src/paraglide`.** Running
  them concurrently can briefly leave a half-written output; both regenerate on the next
  run.
- **Model-written text stays English** in a Spanish app. Stated in the non-goals, and the
  recommended next change.
- **Templates stay English.** A Spanish candidate edits an English template's placeholders
  and headings; their own content is theirs.
