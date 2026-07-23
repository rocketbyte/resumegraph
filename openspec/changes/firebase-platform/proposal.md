# Proposal: firebase-platform

## Why

The engine (`agent-pipeline`, `runs-api`) needs a place to run and persist state. This change
lays down the Firebase platform seam **before** those changes so they plug adapters into a
ready target: the Cloud Functions v2 deploy target for `apps/api`, Firestore/Storage/Auth
enablement with owner-scoped rules, the Firebase Admin SDK initialization, and a local
**emulator suite** so the whole stack runs offline with no cloud credentials.

Per the platform decision (see `openspec/config.yaml`), Functions v2 (Cloud Run underneath)
gives the 60-min timeout ceiling and response streaming the 60–120s writer needs, and scales
to $0 when idle. This change proves a monorepo library (`@cvgs/core`, later `@cvgs/agents`)
bundles into a single deployable function artifact.

## What Changes

- **ADD** capability `firebase-project`: `firebase.json` wiring Hosting → `apps/web` build and
  a Functions v2 codebase → `apps/api`; Firestore rules + indexes; Cloud Storage rules; Auth
  enabled; the `api` HTTPS function (long timeout, streaming) wrapping the existing Hono `app`;
  Firebase Admin SDK initialization exposed as an injectable accessor in `apps/api`.
- **ADD** capability `emulator-dev`: the local emulator suite (Auth, Firestore, Storage,
  Functions, Hosting) with one-command startup; the Admin SDK auto-targets emulators from env;
  documented seed/reset so development and tests run offline.
- Adds `firebase-admin` + `firebase-functions` to `apps/api`; adds `firebase-tools` at the
  workspace root (dev). Owner of **Firebase Admin init + emulators** per the ROADMAP ownership
  table. Does NOT implement `RunStore`/`ResumeFileStore`/`UsageMeter` adapters — those belong
  to their owning changes; this change only provides the initialized clients they build on.

## Impact

- **Owner:** `firebase-project`, `emulator-dev` capabilities; the shared Firebase Admin
  initialization consumed by all later server adapters.
- **Cost:** no LLM calls. Infra: Functions v2 scales to $0 idle; the emulator suite is free and
  local. No billable path is exposed here (no endpoint beyond `GET /health` yet).
- **PII:** no personal data is handled yet, but this change **establishes the boundary**:
  Firestore/Storage security rules are owner-scoped from the start so run records and resume
  blobs (added later) are never world-readable. Retention/delete logic is added by
  `pii-retention-deletion`; the rules here make owner-scoping the default.

## Non-goals

- No run endpoints, no LLM adapter, no auth verification middleware (that is `runs-api` /
  `auth-accounts`). Rules here default to deny + owner-scoped; per-collection specifics land
  with the features that create those collections.
- No production project provisioning or CI deploy step — emulator-first. A real project id and
  deploy wiring are a later, credentialed step.
- No Stripe, no billing.
