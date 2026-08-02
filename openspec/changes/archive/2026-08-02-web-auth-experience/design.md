# Design: web-auth-experience

## Context

The auth helper (`apps/web/src/auth.ts`, from #7) exposes `signIn` (Google popup), `signOut`,
`getIdToken`, and `onAuthChange`. The API verifies whatever ID token arrives and resolves a
`uid` — it is **method-agnostic**, so adding password auth is a client-only concern. What is
missing is (a) password/create/reset helper methods and (b) an actual signed-out page worth
looking at.

## Goals / Non-Goals

**Goals**

- A light, appealing, conversion-oriented split-screen entry page built on the design system.
- Google + email/password sign-in, account creation, and password reset — all client-side.
- Clear inline validation and provider-error messaging; accessible forms.
- Success hands the user to the authenticated app; a signed-out user is never a dead end.

**Non-Goals**

- Navigation shell / in-app screens (#16); server auth changes; MFA; magic-link; extra providers.

## Layout & content

Two-column responsive layout. On wide screens: **left/center ≈ 55%** brand + value, **right ≈ 45%**
form card. On narrow screens the form stacks **on top** (so mobile users reach it without
scrolling past marketing) with a condensed value section below.

**Left/center — the pitch (motivate signup):**

- Brand lockup (logo + wordmark) and a one-line promise: _"Tailor your resume to any job —
  grounded in your real experience."_
- Three value points, each an icon + line, drawn from the product's real guarantees:
  1. _Never invents experience_ — rewrites only from your resume + your confirmed answers.
  2. _ATS-safe formatting_ — single column, exact keywords, quantified bullets (2026 rules).
  3. _A short guided interview_ fills the gaps in your own words.
- A **before → after** mini demo: a small "raw bullet" card transforming into a "tailored,
  quantified, keyword-matched" card, with an **ATS-ready** `Badge`. Static/illustrative — no live
  LLM call on the signed-out page (cost + the metering gate).
- A subtle social-proof / trust line and light, soft background (brand-tinted gradient wash).

**Right — the form card (`Card`):**

- `Tabs`: **Sign in** | **Create account**.
- **Google** `Button` (secondary, with mark) at top; an "or" divider; then the email/password
  `Field`s.
- Sign in: email, password, a **Forgot password?** link. Create account: email, password (with a
  minimum-length hint), and the same Google option.
- **Forgot password** swaps the card to a reset view: email `Field` + _Send reset link_, then a
  confirmation state ("Check your inbox") and a _Back to sign in_ action.
- Submit shows a `loading` button; provider errors map to friendly inline `Alert`s (wrong
  password, user-not-found, email-already-in-use, weak password, popup-closed, network).

## Auth helper extension (`authentication` MODIFIED)

Add to `apps/web/src/auth.ts`, keeping it UI-free (returns/throws, no DOM):

- `signInWithEmail(email, password)` → `signInWithEmailAndPassword`
- `createAccount(email, password)` → `createUserWithEmailAndPassword`
- `sendPasswordReset(email)` → `sendPasswordResetEmail`
- keep `signInWithGoogle` (existing `signIn`), `signOut`, `getIdToken`, `onAuthChange`

All go through the same `getAuthClient()` (emulator-aware in dev). Errors surface as typed
results/thrown `FirebaseError`s that the page maps to messages — the helper does not render.
The server verifier and `Authorization: Bearer <idToken>` contract are unchanged.

## File plan

```
apps/web/src/auth.ts                         # + email/password/create/reset methods
apps/web/src/features/auth/AuthPage.tsx      # split layout container
apps/web/src/features/auth/SignInForm.tsx    # tabs, Google, email/password
apps/web/src/features/auth/ResetPasswordForm.tsx
apps/web/src/features/auth/ValuePanel.tsx    # marketing/demo left panel
apps/web/src/features/auth/authErrors.ts     # FirebaseError code → friendly message map
```

The gate (which screen shows when signed out vs in) is wired by the app shell in #16; here the
`AuthPage` is a self-contained surface driven by the extended helper.

## Decisions

- **Client-only password auth.** Firebase Auth handles credentials, hashing, reset emails, and
  rate limiting. We never see or store passwords; server code stays unchanged and method-agnostic.
- **Marketing lives on the signed-out page, not behind auth.** Value content must be visible
  _before_ signup to reduce drop-off — that is the whole point of this change.
- **No live demo LLM call on the signed-out page.** The before→after is illustrative/static;
  running the real pipeline pre-auth would be unmetered spend behind the #8 gate — not allowed.
- **Friendly error mapping in one module.** Provider error codes are opaque; a single
  `authErrors.ts` map keeps messaging consistent and testable.
- **Reset is a mode of the same card, not a route.** Simpler than routing (no router until #16)
  and keeps the entry surface self-contained.

## Risks / Trade-offs

- [Password UX vs. security] → rely on Firebase's built-in weak-password and rate-limit
  enforcement; show its constraints as hints; never re-implement validation that contradicts it.
- [Enumeration on reset] → show the same "check your inbox" confirmation whether or not the email
  exists (do not reveal account existence), matching Firebase's default behavior.
- [Popup blockers on Google] → surface the `popup-closed`/`popup-blocked` codes as a retry hint.

## Migration Plan

Additive. Extend `auth.ts` and add the `features/auth/*` surface. Until #16 wires routing, the
`AuthPage` can be mounted for signed-out users behind the existing `onAuthChange`. Rollback =
remove the new helper methods and the `features/auth` folder; Google-only sign-in still works.
