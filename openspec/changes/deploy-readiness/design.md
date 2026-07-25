## Context

The deploy path was specified in `firebase-platform` (#4) and never exercised: every test runs
against in-memory fakes (`CVGS_STORE=memory`), so the Firestore adapter, the Cloud Storage
adapter, and the security rules have not executed once. The gaps found here are the ones that
only appear when something actually tries to deploy and serve.

Three are configuration wiring. The fourth — the eagerly-captured API key — is a genuine
Functions v2 trap: `export const app = createApp(buildDeps())` runs at module load, and the
Firebase CLI loads the module during deploy to discover exported functions. At that moment no
secret is bound, so `createAnthropicLlm(apiKey = process.env['ANTHROPIC_API_KEY'])` captures
`undefined` and holds it for the life of the instance. The deploy reports success and every
request fails.

## Goals / Non-Goals

**Goals:**

- `firebase deploy` produces a function that serves a request.
- Credentials arrive from Secret Manager; non-secret config survives the build.
- A deployed API does not serve a wildcard CORS origin by default.
- The stack is exercised against the emulator — the first time the real adapters run.

**Non-Goals:**

- Retention/deletion (`pii-retention-deletion`, #13). Flagged in the proposal, not solved here.
- CI/CD. This makes a manual deploy correct; automating it is separate.
- Changing the function's shape, region, or concurrency.

## Decisions

- **Packaging is one target, and the deploy hook calls it.** `api:package` depends on
  `api:prune` (which already emits `dist/package.json`, the pruned lockfile, and
  `workspace_modules/`) and additionally copies `apps/api/.env.deploy` into the artifact as
  `.env`, which Functions v2 reads at deploy time. `firebase.json`'s predeploy invokes
  `api:package`. Rationale: the artifact mechanism already existed and was simply never called;
  making the hook call one composed target removes the chance of the two drifting again.

- **`.env.deploy` is copied, not committed inside `dist`.** The functions source directory is
  regenerated on every build, so anything committed there is transient. Keeping the file at
  `apps/api/.env.deploy` (git-ignored, with a checked-in `.example`) and copying it during
  packaging gives Functions v2 what it expects without pretending a build output is a source of
  truth.

- **Secrets use `defineSecret`, not the env file.** Anthropic and Stripe keys are bound to the
  function via `secrets: [...]`, so their values come from Secret Manager and never sit in a
  file. This is also why the env-file mechanism above is deliberately limited to _non-secret_
  configuration.

- **Credential resolution moves into the call.** `createAnthropicLlm` no longer reads
  `process.env` in a default parameter; the key is read inside `structured()`. Rationale: it
  removes the deploy-time-discovery trap entirely rather than depending on load order, and it
  matches the composition root's existing promise that "adapters are constructed lazily; no
  network/key access happens here."

- **CORS wildcard is gated on dev mode.** The existing dev predicate (`CVGS_STORE=memory` or
  `CVGS_AUTH=dev`) already marks development. Outside it, an unset `CVGS_CORS_ORIGIN` is a
  misconfiguration: the app logs an explicit error and serves no wildcard. It does not throw —
  a hard failure at module load would break deploy-time discovery, which is the same trap the
  key fix is avoiding.

## Risks / Trade-offs

- **A missing `CVGS_CORS_ORIGIN` in production will surface as browser CORS failures**, not as a
  startup crash. Accepted deliberately: throwing at module load breaks function discovery. The
  logged error names the variable.
- **`.env.deploy` is git-ignored**, so a fresh clone deploys without non-secret overrides and
  falls back to code defaults. The `.example` file documents what to set; the defaults are safe
  (production store, production auth).
- **Secrets must exist in Secret Manager before the first deploy**, or the deploy fails. This is
  louder than the current silent failure and is the intended behavior.

## Migration Plan

No data migration. First deploy requires `firebase functions:secrets:set ANTHROPIC_API_KEY` (and
`STRIPE_SECRET_KEY` if billing is enabled), and a `apps/api/.env.deploy` copied from the example
with the Hosting origin filled in.

## Open Questions

- Should `CVGS_CORS_ORIGIN` accept a comma-separated list for preview channels? Deferred until
  preview deploys exist.
