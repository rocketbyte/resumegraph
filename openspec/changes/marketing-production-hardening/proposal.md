# marketing-production-hardening

## Why

The commercial site is correct and it is not production-grade. Five things were
missing, and every one of them costs either ranking, speed, or truth.

- **The typeface came from Google Fonts.** Two extra DNS + TLS connections and a
  stylesheet round trip, on the critical path, before a single word could paint —
  on every page, in both languages. It also made the privacy page's claim about
  third-party requests untrue.

- **Nothing had a social image.** Every share of any page rendered a blank card.
  For a product whose distribution plan is newsletters and coaches posting links,
  that is the first impression being thrown away.

- **The legal and affiliate pages had no Open Graph tags at all** — not a title,
  not a description.

- **Firebase served no headers.** No caching, so the CDN revalidated hashed
  assets that can never change; and no security headers on a site that is a
  perfect candidate for the strictest policy available, because it runs no
  script and loads nothing cross-origin.

- **No 404 page**, and `/privacy` and `/privacy/` were two URLs for one page —
  a canonical can only name one, so the other competes with it.

- **The home pages' titles and descriptions overran what a result shows** — 73
  and 78 characters of title against roughly 60 rendered, and 236 and 266
  characters of description against roughly 160. Past that a search engine
  truncates, or rewrites the description itself, at which point the copy on the
  page has stopped being the copy in the result.

- **Only the home pages had structured data**, and no page declared the
  organisation or the site as entities.

- **The application origin was indexable.** It rewrites every path to one SPA
  shell, so any URL returns 200 with the same empty document — an unbounded
  supply of identical thin pages under the brand, competing with the marketing
  site every call to action points at. The marketing `robots.txt` asserted the
  app "is not linked here", which was never true.

## What Changes

- **Poppins is self-hosted**: `latin` and `latin-ext` only, four weights, eight
  woff2 files totalling 64 KB. The `devanagari` subset Google also serves — about
  a third of the payload — is dropped, because nothing here sets it. The two
  faces that paint above the fold are preloaded with `crossorigin`; without it
  the browser fetches each one twice.

- **Social cards, generated and shipped**: a 1200×630 PNG per language, rendered
  from the site's own type and colour, referenced by absolute URL. A relative
  `og:image` is dropped by crawlers, which is indistinguishable from shipping
  none.

- **Every page carries the full set**: `og:type`, `og:title`, `og:description`,
  `og:image` with dimensions and alt, and `twitter:card`. They come from the same
  hreflang renderer, so a new page cannot be added without them.

- **Hosting headers**: `immutable` for a year on `/assets/**` and `/fonts/**`;
  `max-age=0, must-revalidate` on HTML, which is the one thing that must
  revalidate because it carries the hashed asset names; and a
  `default-src 'none'` CSP with HSTS, `nosniff`, `Referrer-Policy` and
  `Permissions-Policy`.

- **`trailingSlash: false`** alongside `cleanUrls`, so each page has exactly one
  URL, and a **custom 404** that is `noindex` and offers a way back.

- **Titles and descriptions are brought inside SERP limits** on both home
  pages, and a test holds every page to them.

- **`Organization` and `WebSite` are declared once**, on each home page, and
  referenced by `@id`; subpages get a localised `BreadcrumbList`. One node with a
  stable id is what lets eight pages read as one site.

- **The application origin sends `X-Robots-Tag: noindex, nofollow`** on every
  response, and its `robots.txt` deliberately **allows** crawling — a crawler has
  to fetch a URL to see that header, and disallowing would hide it while the URLs
  got indexed anyway, without content. The marketing `robots.txt` now says what
  is actually true.

- **The privacy pages are corrected in both languages.** They said the only
  third-party request was the typeface. There is now no third-party request at
  all, and the page says that instead — with a test asserting no page links an
  external origin, so the claim and the code cannot drift apart again.

## Non-goals

- **No build-time image pipeline.** The two cards are static assets rendered
  once. A generator would be justified by a dozen; two do not.

- **No analytics, no consent banner, no tag manager.** The site measures nothing,
  which is why the CSP can be `default-src 'none'` and why there is no consent to
  collect.

- **No change to the application's hosting target.** The headers added here are
  scoped to the `marketing` target; `apps/web` is a different surface with
  different needs.

## Impact

- **Affected specs:** `marketing-site` (MODIFIED — the commercial surface gains
  delivery, caching and social-metadata obligations) and `firebase-project`
  (MODIFIED — the application's hosting target gains response headers).

- **Affected code:** `apps/marketing`, `apps/web/public/robots.txt`, and the
  `marketing` and `app` blocks of `firebase.json`. No shared library is touched,
  and no application code changes — the app's entry is a header, not a build.

- **Cost:** **Zero LLM spend.**

- **PII:** **Reduced.** Removing the Google Fonts request removes the only
  third-party that learned a visitor's IP and user agent on page load. The CSP
  forbids any request that could reintroduce one.

## Open questions for the owner

1. **The social cards are English and Spanish variants of the home page's
   promise.** Per-page cards (a distinct one for pricing or affiliates) would
   convert better if link sharing becomes a real channel.
2. **HSTS is set without `preload`.** Submitting the domain to the preload list
   is a one-way door and should be a deliberate decision, not a side effect of
   this change.
