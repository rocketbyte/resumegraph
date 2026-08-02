## Why

The deployed SPA is unusable: it tells the user "Please sign in to continue" but has **no
sign-in control anywhere**. `signIn()` exists in `apps/web/src/auth.ts` and is never called.

This was invisible until a real deploy. In dev-auth the API accepts an `x-owner-id` header, so
the SPA never needs a token; in tests the client is a fake. Only production — where the Firebase
token verifier rejects the header — exposes it: every owner-scoped request returns 401, the app
shows its signed-out message, and the user has no way out.

`auth-accounts` (#7) built the auth helper UI-free and stated that `web-tailoring-flow` (#10)
"wires it in." #10 wired the token onto requests and surfaced the 401 as a signed-out state, but
never added the control to leave that state. This change closes that gap.

## What Changes

- **A sign-in control.** The header offers "Sign in with Google" when signed out and a sign-out
  control when signed in, driven by live Firebase auth state (`onAuthStateChanged`), not a
  one-shot check.
- **The signed-out message becomes actionable** — it accompanies, or is replaced by, the
  sign-in control rather than being a dead end.
- **`auth.ts` exposes an auth-state subscription** (still UI-free) so the app can react to
  sign-in/out without reaching into Firebase directly.
- Dev behavior is unchanged: with dev-auth the `x-owner-id` fallback still authorizes, so the
  local loop keeps working whether or not a user signs in.

## Capabilities

### Modified Capabilities

- `tailoring-ux`: the signed-out state exposes a working sign-in action; the app tracks live
  auth state and reflects it in the header.

## Impact

- **Modified:** `apps/web/src/auth.ts` (add a UI-free auth-state subscription),
  `apps/web/src/app/app.tsx` (auth control + state), `apps/web/src/app/app.spec.tsx` (coverage).
- **Dependencies:** none added.
- **Cost/PII:** none. This is client-side auth wiring; no new data is stored or sent beyond the
  ID token the client already attaches.
