# Proposal: custom-domain-cutover

## Why

The app now answers on **`resumegraph.io`** — DNS points at Firebase Hosting and the site serves
over HTTPS. Two things do not follow the domain automatically, and both are silent failures for
every visitor who uses it:

- **CORS.** `CVGS_CORS_ORIGIN` holds exactly one origin (`https://resume-graph-stack.web.app`), so
  every API call from `https://resumegraph.io` dies at the preflight with no
  `Access-Control-Allow-Origin`.
- **Auth.** Firebase Auth trusts an explicit list of authorized domains. `resumegraph.io` is not on
  it, so sign-in is refused on the very screen a new visitor lands on.

Pinning the variable to the new domain instead trades one breakage for two: the `web.app` origin
stops working, and — because preview-channel widening is derived from a Hosting-style configured
origin — **every PR preview loses API access**. The variable needs to hold more than one origin.

## What Changes

- **MODIFIED** `firebase-project` (owner #4, previously modified by #12): the CORS configuration
  accepts **one or more** origins. A request is served when it matches any configured origin, and
  preview-channel widening derives from **each** Hosting-style entry, so a custom primary domain no
  longer costs the previews their access. The dev wildcard and the refuse-and-report behavior when
  nothing is configured are unchanged.
- Deployed configuration (`apps/api/.env.deploy`, the CI variable) lists the apex domain and the
  `web.app` site.
- The custom domain is added to the Firebase Auth authorized-domain list.

## Impact

- **Owner:** owns no capability. Modifies one, named above. No new endpoint, port, adapter, or
  collection; the change is one function in `apps/api/src/app.ts` plus configuration.
- **Cost:** none. No LLM call, no request path, no storage touched.
- **PII:** none. CORS decides which browser origins may call the API; it moves no personal data and
  is not an authorization mechanism — every route still verifies the caller's token.
- **Security:** the policy stays an allowlist. Multiple entries widen it only to origins an
  operator wrote down, plus preview channels of a Hosting site already listed — the anchored
  `<site>--<channel>` match is unchanged, so a lookalike host still fails.

## Non-goals

- No custom **auth** domain (`auth.resumegraph.io`). `VITE_FIREBASE_AUTH_DOMAIN` keeps pointing at
  `resume-graph-stack.firebaseapp.com`; changing it affects the sign-in redirect flow and deserves
  its own change.
- No `www` host. It has no DNS record yet; adding one is a DNS decision, and the origin list is
  where it would be reflected afterwards.
- No API custom domain. The SPA still calls the function's direct URL, which the streaming
  endpoint requires (a Hosting rewrite caps at 60s).
- No redirect policy between `web.app` and the apex domain.
