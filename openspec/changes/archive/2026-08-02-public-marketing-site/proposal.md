# Proposal: public-marketing-site

## Why

`resumegraph.io` serves the **application** — a client-rendered SPA behind an auth gate. A visitor
who has never heard of the product lands on a sign-in screen, and a crawler sees an empty
`<div id="root">`. For a product whose acquisition channel is people searching "tailor my resume to
a job description", that is the entire funnel missing its first step.

The two properties want opposite things. Marketing wants pre-rendered HTML, crawlable content,
cacheable assets, and room for analytics. The app wants none of that: it is invisible to search by
design, and it holds a session that third-party marketing scripts have no business sharing an
origin with — Firebase persists ID tokens per origin, so a script on the landing page and the
user's token would otherwise live in the same storage.

## What Changes

- **ADDED** `marketing-site`: the public commercial surface at the apex — what the product does,
  how it works, what it costs, and a call to action into the app. Statically rendered, no
  authentication, no personal data, no model calls. **Its pricing and plan inclusions are
  generated from the plan catalog**, not written by hand, so the page cannot advertise a price or
  an allowance the product does not honor.
- **MODIFIED** `design-system` (owner #14): the token layer moves from inside `apps/web` into a
  workspace design library that any app may consume, so both properties render one brand from one
  source. Token names, values, theming, and the primitives are unchanged.
- **MODIFIED** `firebase-project` (owner #4, previously modified by #12, #22): Hosting serves **two
  targets** — the marketing site at the apex and the app at `app.resumegraph.io`. The app's origin
  joins the CORS allowlist and the Auth authorized domains; CI builds and deploys both.

## Impact

- **Owner:** owns `marketing-site`. Modifies `design-system` and `firebase-project`. One new Nx
  app (`apps/marketing`) and one new library (`libs/ui-tokens`). No new endpoint, port, adapter, or
  collection — the marketing site talks to no API.
- **Cost:** **zero LLM spend.** The site makes no model call and no API call at all; it is static
  files on a CDN.
- **PII:** none. No sign-in, no form that collects personal data, no cookie set by us, no analytics
  vendor introduced by this change. Moving the app to its own origin **narrows** exposure: whatever
  scripts the marketing page grows later cannot reach the app's token storage.
- **Users:** everyone signed in today must sign in again once, because Firebase persistence is
  per-origin and the app's origin changes. With the current user count this is the cheapest moment
  this will ever cost.

## Non-goals

- No blog, CMS, or content pipeline yet — the structure leaves room for one; filling it is content
  work, not this change.
- No analytics, tag manager, or marketing pixel. Adding one is a decision with privacy consequences
  and belongs to whoever makes it, deliberately.
- No signup form on the marketing site. The call to action links into the app, which already owns
  authentication — two sign-up surfaces is two bugs.
- No custom auth domain (`auth.resumegraph.io`) and no API domain; both remain as they are.
- No redirect policy between `web.app` and the apex, and no `www` record.
