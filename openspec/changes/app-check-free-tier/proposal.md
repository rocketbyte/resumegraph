# app-check-free-tier

## Why

App Check (`production-capacity`, #98) is built but off. Turning it on uses reCAPTCHA (Google
Cloud Fraud Defense), whose Essentials tier is free up to 10,000 assessments a month, with one
assessment spent per App Check token. The web currently refreshes tokens on a timer, which spends
assessments on idle tabs, and reCAPTCHA's floating badge would sit over the sign-in page. The
privacy policy does not yet say reCAPTCHA runs in the application.

## What Changes

- The web fetches an App Check token only when an API call needs one (no background refresh). With
  a 6-hour token TTL, an active user costs about one assessment per 6 hours.
- reCAPTCHA's corner badge is hidden, and the sign-in page shows the notice Google requires in its
  place ("protected by reCAPTCHA… Google Privacy Policy and Terms of Service apply"), only when a
  site key is configured, in both languages.
- The privacy policy (en/es), `PROCESSORS` and `docs/data-protection.md` say the application uses
  reCAPTCHA and what it receives; `docs/production-capacity.md` §7 gives the key settings and the
  cost.

## Capabilities

### Modified Capabilities

- `api-protection`: the web attaches a token on demand, without background refresh, and discloses
  reCAPTCHA where it runs.

## Impact

- `apps/web`: `app-check.ts`, `features/auth/AuthPage.tsx` and `auth.css`, `styles.css`, messages.
- `apps/marketing`: privacy pages. `libs/core`: `PROCESSORS`. Docs as above.
- **PII:** reCAPTCHA receives browser and interaction signals to score requests, under Google's
  terms, as part of the existing Google Cloud processor. No change to what the product stores.
- **Cost:** within the free tier at current volume; Premium is $8 a month above 10,000.
- **Zero LLM spend.**
