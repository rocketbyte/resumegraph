# Proposal: auth-accounts

## Why

`runs-api` (#6) wired an `OwnerResolver` seam with a dev default. This change fills it with
real **Firebase Auth** verification so runs are scoped to an authenticated user, and adds a
minimal **user profile** so later features (metering plans, retention) have a stable account
record. This is the prerequisite for the metering launch gate (#8): metering counts runs per
authenticated user.

## What Changes

- **ADD** capability `authentication`: the API verifies a Firebase ID token
  (`Authorization: Bearer …`) and resolves the caller's `uid`; unauthenticated requests to run
  endpoints are rejected with 401. A dev bypass (env-gated) keeps local/offline runs open. The
  web app gets a thin Firebase Auth client helper (sign-in / token) for `web-tailoring-flow`
  (#10) to wire into the UI.
- **ADD** capability `user-profile`: a `UserProfile` record per user (`uid`, `email`,
  `created_at`), upserted on first authenticated access, retrievable by its owner via `GET /me`.
  Backed by a `ProfileStore` port + Firestore adapter.
- Replace the production `OwnerResolver` in the composition root with the Firebase verifier
  (dev resolver still used when `CVGS_AUTH=dev`).

## Impact

- **Owner:** `authentication`, `user-profile` capabilities; the real `OwnerResolver`
  implementation that fills the seam from #6.
- **New port:** `ProfileStore` in `libs/core` (get/upsert), Firestore adapter in `apps/api`.
- **Cost:** no LLM calls. `verifyIdToken` is a local/cached verification (no per-request billing).
- **PII:** a `UserProfile` holds email (personal data) — marked `@pii`, owner-scoped, and
  covered by the retention/delete path in `pii-retention-deletion` (#11). Auth tokens are never
  persisted.

## Non-goals

- No roles/permissions beyond owner scoping; no org/multi-tenant model.
- No billing or plan fields yet — `usage-metering-billing` (#8) adds plan/quota to the account.
- No sign-in UI wiring — the web client helper is provided; the screen is built in #10.
