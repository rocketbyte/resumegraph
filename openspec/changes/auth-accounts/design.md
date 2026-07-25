## Context

The `OwnerResolver` seam from #6 is `(c) => Promise<string> | string`. This change provides a
Firebase implementation that verifies the request's ID token and returns the `uid`, and adds a
profile record so the account exists as a first-class thing before plans (#8) and retention
(#11) attach to it. Everything stays testable offline: the verifier is injectable, so route
tests use a fake resolver and never call Firebase.

## Goals / Non-Goals

**Goals:**

- Real token verification on the API; 401 on missing/invalid token; `uid` as the owner.
- A dev bypass so local/offline development and the test graph don't need Auth.
- A `UserProfile` upserted on first access, retrievable via `GET /me`, owner-scoped.
- A thin web Auth client helper the UI change (#10) consumes.

**Non-Goals:**

- Roles/permissions, orgs, plan fields (that's #8), or the sign-in screen (#10).

## Decisions

- **Firebase verifier as `OwnerResolver`.** `createFirebaseOwnerResolver()` reads
  `Authorization: Bearer <idToken>`, calls `getAuthAdmin().verifyIdToken(token)`, and returns
  `decoded.uid`. Missing/invalid → throw `UnauthorizedError`. The Admin SDK auto-targets the
  Auth emulator by env, so verification works offline against emulated users.
- **401 via `app.onError`.** Routes keep calling `deps.owner(c)`; a thrown `UnauthorizedError`
  is mapped to a 401 JSON body by a single `onError` handler on the app — routes don't each
  handle auth. Other domain errors map to appropriate codes; unknown → 500.
- **Env-gated composition.** `buildDeps` picks the resolver: `CVGS_AUTH=dev` → `devOwnerResolver`
  (local/offline), otherwise the Firebase verifier. Tests always inject a fake resolver.
- **Profile upsert-on-access.** `ProfileStore.upsert` writes `users/{uid}` (merge) with
  `uid`, `email`, `created_at` (set once). `GET /me` resolves the owner, upserts, and returns
  the profile. This avoids a write on every run while guaranteeing the record exists when needed.
- **Web client helper.** `apps/web/src/auth.ts` initializes the Firebase client SDK from Vite
  env and exposes `signIn`, `signOut`, `getIdToken`. Kept UI-free; #10 wires it into the screen.
  It reads emulator config in dev so the whole loop is local.

## Risks / Trade-offs

- [verifyIdToken cost/latency] → negligible; keys are cached by the Admin SDK. No per-request
  billing.
- [Dev bypass shipping to prod] → `CVGS_AUTH=dev` is explicit and defaults to _off_ (verifier is
  the default); documented as local-only, same posture as the allow-all meter.
- [Web auth needs the emulator to test] → the web helper is thin and typechecked; its live path
  is exercised through the emulator in #10, not the offline test graph.

## Migration Plan

Additive: new `ProfileStore` port + adapter, a verifier, a `GET /me` route, `onError` handler,
and a web helper. No data migration. Rollback = revert to the dev resolver default.

## Open Questions

- Whether `GET /me` should also return plan/quota once #8 lands — likely yes; #8 extends the
  profile/response rather than adding a second endpoint.
