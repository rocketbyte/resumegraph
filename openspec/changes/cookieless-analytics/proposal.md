# cookieless-analytics

## Why

The landing page, the Instagram posts and the app's buttons are all tagged (`?from=`, `utm_*`),
but nothing reads the tags: there is no way to tell which page or post brings people who sign up
and pay. The product's privacy promises rule out the usual answer — the marketing site states it
sets no cookies and its CSP admits one known script — so measurement has to keep those promises.

## What Changes

- **Umami Cloud (Hobby)** counts page views on `resumegraph.io` and `app.resumegraph.io`, and
  three named steps in the app: `signed-up`, `checkout-started`, `purchased`.
- **Production only:** the tag carries `data-domains`, so development and preview deploys count
  nothing. **Do Not Track** is honoured (`data-do-not-track`).
- **Nothing identifying is sent.** No cookies, no account id, no email, no content. In the app every
  event passes through `window.umamiBeforeSend`, which replaces document ids in the path and drops
  every query parameter except campaign tags (`utm_*`, `from`) — a PayPal return token or a
  document id never leaves the browser.
- **Marketing CSP** admits `https://cloud.umami.is` (script) and `https://gateway.umami.is`
  (connect) and nothing else; the tests that guard "one known script" and "no other third party"
  are narrowed to name exactly this tag and host.
- **Disclosure:** the privacy policy (both languages) names Umami, what it receives, US servers,
  6-month retention and Do Not Track; `PROCESSORS` and `docs/data-protection.md` list it.

## Capabilities

### New Capabilities

- `product-analytics`: cookieless visit and funnel counting, limited to production, honouring Do
  Not Track, and scrubbed of identifiers before sending.

## Impact

- `apps/marketing`: every page's `<head>` (the tag), `privacy` pages, `render.spec.ts`.
- `apps/web`: `index.html` (the tag), `src/analytics.ts` (events and the scrubber),
  `features/auth/actions.ts` (sign-up), `shell/AppShell.tsx` (checkout and purchase),
  `auth.ts` (Google sign-in reports whether the account is new), `main.tsx`.
- `libs/core`: `PROCESSORS` gains Umami. `firebase.json`: the marketing CSP.
- **PII / retention:** Umami receives page addresses (scrubbed in the app), referrer, browser,
  device, language and country (derived from the request), and three step names. No cookie, no
  identifier, no content. Retention 6 months (Umami's Hobby plan). Account deletion has nothing to
  delete there: no record is tied to an account.
- **Observability rule:** the account uid remains the only identifier that leaves the runtime, and
  analytics does not send even that.
- **Zero LLM spend.**
