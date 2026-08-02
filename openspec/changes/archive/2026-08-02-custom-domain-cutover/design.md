# Design: custom-domain-cutover

## Context

`deploy-readiness` (#12) pinned CORS to one configured origin and made a missing configuration a
reported misconfiguration rather than a silent `*`. A later fix widened the policy to Firebase
Hosting **preview channels**, derived from the configured origin: `<site>--<channel>-<hash>.web.app`
is unknowable ahead of time, so it cannot be listed.

Both decisions assumed a single origin. A custom domain breaks that assumption — the app is now
reachable at `resumegraph.io` and at `resume-graph-stack.web.app`, and previews hang off the
second while users arrive at the first.

## The change

`corsOrigin()` returns a **list**. The configured value is split on commas, trimmed, and emptied of
blanks; everything downstream iterates.

```
CVGS_CORS_ORIGIN="https://resumegraph.io,https://resume-graph-stack.web.app"

matcher(reqOrigin):
  normalize (strip trailing dot)
  → exact match against any configured origin ?  serve the request's exact origin
  → matches the preview pattern of any Hosting-style entry ?  serve it
  → otherwise ""   (no allow-origin; the browser refuses)
```

Three properties are deliberately preserved from the single-origin version:

- **The reflected value is the request's origin, dot and all.** A browser reaching the site as
  `https://host.web.app.` sends that exact origin, and an allow-origin that differs by a dot fails
  the comparison.
- **Preview widening is anchored.** It derives from each Hosting-style entry, matching only
  `<site>--<channel>.<apex>` of that site. `other--x.web.app` and `site--x.web.app.evil.example`
  still fail; a custom-domain entry contributes no preview pattern at all.
- **Empty means refused, not open.** No configuration outside dev still logs and serves nothing.

Splitting on commas keeps the variable a plain string, which is what Cloud Functions env config,
`.env.deploy`, and a GitHub Actions variable can all carry without ceremony.

## Operational parts that are not code

- **Firebase Auth authorized domains.** Sign-in is refused from any domain not on the list, and the
  list takes no wildcards. `resumegraph.io` is added to it. This is Identity Platform config, not
  something a deploy carries.
- **`CVGS_CORS_ORIGIN`** is set in two places that must agree: `apps/api/.env.deploy` (packaged
  into the function artifact) and the `CVGS_CORS_ORIGIN` GitHub Actions **variable** used by the CI
  deploy job. A change in one without the other reverts on the next deploy.

## Alternatives considered

- **Point the variable at the custom domain only.** Rejected: it drops the `web.app` origin and,
  because preview widening derives from a Hosting-style origin, silently removes API access from
  every PR preview.
- **A regex in the variable.** Rejected: an operator typo becomes an open CORS policy, and the
  anchored preview pattern already covers the one case that genuinely cannot be enumerated.
- **Proxy the API under `resumegraph.io/api` via Hosting rewrite.** Rejected: Hosting caps proxied
  requests at 60s and the writer streams for 60–120s — the reason the SPA calls the function's
  direct URL in the first place.

## Risks

- **Config drift** between `.env.deploy` and the CI variable — called out above; both are listed in
  the tasks.
- **A stale `web.app` link** in someone's bookmark keeps working, which is intended during the
  cutover; a redirect policy is a separate decision.
