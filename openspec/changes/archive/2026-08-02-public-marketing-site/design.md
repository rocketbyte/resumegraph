# Design: public-marketing-site

## Context

The app is a Vite/React SPA deployed to a single Firebase Hosting site, now reachable at
`resumegraph.io`. `web-design-system` (#14) put the token layer inside `apps/web`;
`usage-metering-billing` (#8) and `web-account-settings` (#21) put plan prices and inclusions in
`libs/core`. A commercial page needs both, and needs to be served from somewhere the app is not.

## Goals / Non-Goals

**Goals**

- A crawlable page that explains and prices the product, at the apex.
- Pricing generated from the plan catalog, so the page cannot advertise what the product won't do.
- One brand: the same tokens as the app, not a copy.
- The app on its own origin, with CORS and Auth following it.

**Non-Goals**

- Blog/CMS, analytics, a signup form, a custom auth domain, `www`.

## Two targets, one repo

```
resumegraph.io       ← hosting target "marketing"  → apps/marketing/dist
app.resumegraph.io   ← hosting target "app"        → apps/web/dist
api-…run.app         ← unchanged (direct URL; Hosting caps proxies at 60s)
```

`firebase.json`'s single `hosting` object becomes an array of two, each with a `target`, and
`.firebaserc` maps targets to Hosting sites. `firebase deploy --only hosting:marketing` then
touches nothing else — the split is what makes a copy edit unable to break the product.

Keeping both in this repo is the point: the marketing site imports `@cvgs/core` for the plan
catalog and `@cvgs/ui-tokens` for the brand. A separate project would mean prices maintained by
hand in two places, which is how a landing page ends up advertising a plan that no longer exists.

## Pricing without a second source of truth

The page must be static HTML (crawlers, and a page that paints before JS is a better first
impression). The plan catalog is TypeScript. The join happens **at build time**: a small Vite
plugin renders the pricing section from `PLANS` and injects it into `index.html` through
`transformIndexHtml`.

```ts
// vite.config.mts
transformIndexHtml: (html) =>
  html.replace('<!--PRICING-->', renderPricing(PLANS));
```

So the shipped HTML contains the prices as text — no fetch, no hydration, no client-side pricing
logic — and a catalog change reaches the page on the next build with no copy edit. `renderPricing`
is a pure function over the catalog, which makes it directly testable.

Escaping: the catalog is repo-authored data, but it is rendered into HTML, so the renderer escapes
its inputs rather than trusting provenance that a future contributor may not preserve.

## Tokens become a library

`apps/marketing` cannot import from `apps/web` — Nx boundaries forbid app-to-app dependencies, for
good reason. `apps/web/src/ui/tokens.css` therefore moves to `libs/ui-tokens`, a CSS-only package
tagged `scope:design`, and both apps import it. `apps/web/src/styles.css` changes by one line; the
values, names, and theming are untouched.

A new scope tag is added to the boundary rules (`scope:web` and `scope:marketing` may depend on
`scope:design`; `scope:design` depends on nothing), keeping the clean-architecture constraint
explicit rather than loosening it.

## Content

The page states what the product is, how it works in three steps, what it costs, and answers the
question every resume tool has to answer — _does it make things up?_ The honest answer is the
product's differentiator, so it is on the page rather than buried: the rewrite uses only what the
resume says and what the candidate confirms in the interview, and anything ungrounded is reported
as missing rather than written.

Copy discipline mirrors the plan card (#21): no feature the product lacks, no "unlimited" while a
cap is enforced. The pricing section can't drift because it is generated; the prose is short enough
to audit.

## Alternatives considered

- **Marketing at `resumegraph.io/`, app at `/app`** (same origin). Rejected: marketing pages
  accumulate third-party scripts, and Firebase persists ID tokens per origin — a shared origin puts
  every future analytics vendor in the same storage as the user's session.
- **A separate repo or a hosted site builder.** Rejected for now: it severs the page from the plan
  catalog and the tokens, which is precisely the drift this design prevents. Reconsider if a
  non-engineer owns the page.
- **Rendering pricing client-side from `@cvgs/core`.** Rejected: the number a crawler and a
  no-JS visitor see is the number that sells the product.
- **A React app for the marketing site.** Rejected: a landing page that ships a framework to render
  static text pays a bundle for nothing.

## Risks

- **Everyone signs in again**, once, because the app's origin changes. Unavoidable with per-origin
  token storage; cheapest now.
- **The CI variable and `.env.deploy` must agree** on the CORS list, as with #22.
- **Two Hosting sites must exist in the project** before a targeted deploy resolves; creating them
  is an operator step, listed in the tasks.
