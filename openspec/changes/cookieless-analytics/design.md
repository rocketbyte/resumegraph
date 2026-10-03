# Design — cookieless-analytics

## Why Umami Cloud

Google Analytics sets cookies (a consent banner in the EU), sends data to Google for its own use,
and would break the marketing site's privacy statement and CSP. Cloudflare Web Analytics is free
and cookieless but records page views only — no custom events, so no sign-up or purchase funnel.
Umami is cookieless, keeps no personal data, supports events and funnels, and its Hobby plan
(100K events a month, one website, six months) covers the current traffic. Servers: US.

## One website, two hosts

The Hobby plan allows one website. Every event carries its hostname, so the marketing site and the
app share it and are told apart by hostname in the dashboard.

## Where the events are fired

At the layer that already knows the outcome, never inside the SDK helpers: sign-up in the auth
actions (`auth.ts` only reports whether a Google sign-in created the account), checkout and
purchase where the shell hands the billing client to the checkout page. `purchased` fires only
when the confirmation actually applied.

## Scrubbing

The marketing site's addresses carry no ids, and its inline script removes `lang` before the
deferred tracker runs, so it needs no hook (and its CSP admits no second inline script). The app's
addresses do carry document ids and, on return from PayPal, a token; `umamiBeforeSend` rewrites
the path and query of both the page address and the referrer before anything is sent.

## Not done

Serving the tracker through our own domain would recover visitors whose ad blocker blocks
`cloud.umami.is`. Deferred until the numbers show it matters.
