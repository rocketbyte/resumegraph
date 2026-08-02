## Why

`firebase-platform` (#4) specified a deployable function and a pruned, self-contained artifact,
and both mechanisms exist and work. But **nothing connects them to an actual deploy**, and three
runtime-config gaps mean a `firebase deploy` today produces a function that cannot serve a
request:

- `firebase.json`'s `predeploy` runs `pnpm nx build api`. The deployable artifact is produced by
  `api:prune` — that is what emits `dist/package.json`, the pruned lockfile, and
  `workspace_modules/` for `@cvgs/core` and `@cvgs/agents`. Deploying after a plain build ships
  a `dist/` with no dependency manifest; the function dies on its first `require`.
- **`ANTHROPIC_API_KEY` has no route into the Functions runtime.** `main.ts` calls
  `process.loadEnvFile()`, a no-op there, and the functions source is `apps/api/dist` — a build
  artifact, so any `.env` placed in it is destroyed by the next build. The billable path is
  simply unreachable in production.
- **`CVGS_CORS_ORIGIN` defaults to `*`.** Correct for local dev, wrong for a deployed API.

Separately, the adapter resolves the API key at construction time (`createAnthropicLlm(apiKey =
process.env[...])`, called from `buildDeps()` at module load). Functions v2 runs module load
during deploy-time discovery, when no secret is bound — so the key must be read lazily, at call
time, or it is captured as `undefined`.

## What Changes

- **`firebase.json` predeploy runs the packaging target**, not the bare build.
- **A packaging target** (`api:package`) composes `prune` with a copy of non-secret runtime
  config into the artifact, so `apps/api/dist` is deployable in one command.
- **Secrets are declared as Functions v2 secrets** (`defineSecret`) and bound to the function, so
  Anthropic and Stripe credentials come from Secret Manager rather than an env file that cannot
  survive a build.
- **The Anthropic adapter resolves its key lazily**, at call time rather than construction time.
- **CORS refuses to fall back to `*` outside dev**, and says so loudly rather than silently
  serving a wildcard from a deployed origin.
- **Deploy is documented** end to end, including the direct-function-URL requirement for the
  streaming endpoint.

## Capabilities

### New Capabilities

<!-- none — this completes `firebase-project`'s existing deploy story -->

### Modified Capabilities

- `firebase-project`: the deploy hook builds the packaged artifact; runtime secrets and
  non-secret config have a defined path into the Functions runtime; CORS is origin-pinned
  outside dev.

## Impact

- **Modified:** `firebase.json`, `apps/api/package.json` (nx targets),
  `apps/api/src/{main,app}.ts`, `apps/api/src/adapters/anthropic-llm.ts`,
  `apps/api/README.md`, `.env.example`, `.gitignore`.
- **Dependencies:** none added.
- **Cost/PII:** no change to what is stored or sent. This change makes the billable LLM path
  _reachable_ in production for the first time, so the metering gate from
  `usage-metering-billing` (#8) — already applied — is what stands between a deployed function
  and unbounded spend. Note `pii-retention-deletion` (#14) is still unimplemented: a deployed
  environment stores resume text and interview answers with no retention TTL and no delete
  path. Deploying before #13 is a deliberate choice the owner must make, not an oversight this
  change resolves.
