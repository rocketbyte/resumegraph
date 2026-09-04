# marketing-spanish-locale

## Why

The commercial site is English only. The product's audience is people applying
for jobs, and a very large part of that audience — including the operator's own
market — reads Spanish first. A candidate who has to read the pitch in a second
language to decide whether a product understands job-hunting has already been
told something about who it was built for.

There is also nothing to rank. Every Spanish query for this category currently
reaches a page written in English, which competes for none of it.

## What Changes

- **Four Spanish pages under `/es/`** — the front page, privacy, terms and the
  affiliate programme — with **translated slugs** (`/es/privacidad`,
  `/es/terminos`, `/es/afiliados`), because a Spanish-language URL is part of
  what a Spanish-language result is ranked on.

- **A language toggle in the masthead**, showing the language you would switch
  **to**, linking the **same page** in that language rather than that language's
  home page.

- **The renderers are parameterised by locale, not duplicated.** A `SiteCopy`
  bundle carries every string; a renderer takes one and knows nothing else about
  language. The alternative — a second copy of each renderer — drifts, silently,
  because nobody proof-reads the page they do not speak.

- **A full hreflang cluster**: self-referencing canonical, reciprocal `en`/`es`
  alternates on both sides, `x-default` on English, `og:locale` and
  `og:locale:alternate`. The URL for every page in every language comes from one
  table, used by the canonical, the alternates and the toggle alike.

- **`sitemap.xml` carries all eight URLs**, each declaring the same cluster via
  `xhtml:link`, so a crawler that reads only the sitemap sees the identical
  pairing.

- **The structured data is localised** — the `FAQPage` carries the Spanish
  questions and both graphs declare `inLanguage`.

## Non-goals

- **No server-side language negotiation.** A URL never varies its content by
  request header: each one stays a single document, which is what keeps both
  language trees crawlable and the hreflang cluster resolvable.

  A first-time visitor **is** sent to the language their browser prefers, but
  only from the site **root**, only in the client, and only until they choose
  otherwise — the choice is remembered and always wins. Deep links are never
  redirected, because bouncing a shared URL is both hostile to the person who
  received it and the specific behaviour that makes a language-detecting site
  uncrawlable.

- **No cookie, and nothing sent to the server.** The remembered preference lives
  in the visitor's own browser.

- **No third language, and no translation framework.** Two locales is a table,
  not an i18n runtime. A third would justify one; two do not.

- **The application is untouched.** `apps/web` remains English. This is the
  commercial origin only, and the toggle does not follow a visitor into the app.

- **No translated plan names.** "Free", "Pro" and "On demand" come from the
  catalog and stay as they are — they are product identifiers a buyer will see
  again on an invoice.

## Impact

- **Affected specs:** `marketing-site` (MODIFIED — the commercial surface serves
  two languages, and gains the obligations that come with that).

- **Affected code:** `apps/marketing` only — the four Spanish pages, a locale
  layer, the copy bundle, the SEO renderers, the Vite input map and route table,
  `sitemap.xml`, and tests. `libs/core` is untouched.

- **Cost:** **Zero LLM spend.** The Spanish copy is written into the repo, not
  generated at build or request time.

- **PII:** **None.** Eight static pages, session-free and formless, exactly as
  before.

## Open questions for the owner

1. **The Spanish is Latin American neutral and uses `tú`.** If the priority
   market wants `usted`, or peninsular forms, that is a copy pass over one file.
2. **A native review.** The copy is written rather than machine-translated, but
   it has not been read by a native speaker of the target market, and product
   copy is exactly where register slips are visible.
3. **The legal pages are translations of documents that have not themselves been
   reviewed by a lawyer** — that caveat compounds rather than resets here.
