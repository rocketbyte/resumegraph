# web-security-hardening

## Why

A review scored the app's security about 7/10. Data access, authentication, payments and secrets
are sound, but two standard layers were missing: the app (`app.resumegraph.io`) sent no Content
Security Policy and no anti-framing header, and nothing flagged known-vulnerable dependencies —
`pnpm audit` found 8 high-severity advisories in production dependencies, all transitive through
the Firebase SDKs.

## What Changes

- **Dependencies:** vulnerable transitive packages pinned to patched versions inside the ranges
  their parents accept (`pnpm-workspace.yaml` overrides); `hono` and `react-router-dom` updated
  within their majors. High 8 → 0. CI fails on any high or critical advisory in production
  dependencies. Dependabot opens grouped weekly minor/patch PRs, one per major, and GitHub Actions
  updates.
- **App headers:** `X-Frame-Options: SAMEORIGIN` and `Permissions-Policy` (no camera, microphone,
  geolocation) are enforced. A Content Security Policy ships **report-only**, reporting to Sentry,
  listing exactly the services the app uses; it is enforced once a week of real use reports nothing.
  The inline theme script is allowed by hash, and a test recomputes it.

## Capabilities

### New Capabilities

- `web-security`: dependency audit gate and automated updates; the app's security headers and
  their staged rollout.

## Impact

- `pnpm-workspace.yaml`, `pnpm-lock.yaml`, `package.json`, `apps/api/package.json`,
  `.github/workflows/ci.yml`, `.github/dependabot.yml`, `firebase.json` (`app` target),
  `apps/web/src/security-headers.spec.ts`, `docs/production-capacity.md` §7.
- Remaining moderate advisories need major upgrades (uuid 11, react-router 7); Dependabot proposes
  them as their own PRs.
- **PII:** CSP reports carry the page address and the blocked resource's address, no content; they
  go to the existing Sentry processor.
- **Zero LLM spend.**
