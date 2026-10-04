# Design — app-check-free-tier

## Why reCAPTCHA, not Turnstile

Cloudflare Turnstile is free without limit, but Firebase App Check has no native provider for it,
so it would need a custom provider in the web and a verifier in the API. reCAPTCHA is already
wired end to end, and its free tier covers the expected volume, so it stays.

## Spending assessments only when needed

Each App Check token costs one assessment. With `isTokenAutoRefreshEnabled: false`, the SDK gets a
token on the first `getToken` and reuses it until it expires; nothing is spent while a tab sits
idle. The token TTL (a console setting, 6 hours) bounds how often an active user spends one.

## The badge and the notice

Google permits hiding the badge when its notice is visible in the user flow. The notice is shown
on the sign-in page, which every user passes through, and only when a site key is configured so a
build without App Check does not claim reCAPTCHA protection.
