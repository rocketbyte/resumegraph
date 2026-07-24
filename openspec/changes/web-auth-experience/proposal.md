# Proposal: web-auth-experience

## Why

Today the only way in is a lone "Sign in with Google" button in the app header (`web-auth-signin`,
#13). There is no signed-out home, no email/password option, no way to recover a password, and
nothing that tells a first-time visitor **why** they should hand over their resume. That is the
biggest drop-off point in the funnel.

This change builds the **sign-in experience**: a beautiful, light, split-screen entry page whose
left/center panel *sells the product* (what it does, the before→after transformation, ATS-safe
output) and whose right panel is the **auth form** — Google SSO, email + password, create account,
and a forgot-password/reset flow. It is the front door, built on the design system (#14).

## What Changes

- **ADD** capability `auth-experience`: the unauthenticated marketing + auth surface —
  a split layout (value/demo content on the left/center, form on the right), a **Sign in /
  Create account** tabbed form, a **Google** button, inline validation and error messaging, and
  a **Forgot password → reset email** flow with a confirmation state. On success the user lands in
  the app.
- **MODIFY** `authentication`: extend the web Firebase Auth client helper beyond Google to also
  support **email/password sign-in**, **email/password account creation**, and **sending a
  password-reset email**, while staying UI-free. The **server** contract is unchanged — every
  method still yields a Firebase ID token that the existing verifier resolves to a `uid`; no new
  API surface and no change to token verification.

## Impact

- **Owner:** `auth-experience` (new). Extends the existing `apps/web` auth helper
  (`authentication`, owned by `auth-accounts` #7) — this change is that helper's single modifier
  for password methods.
- **Cost:** none. No LLM calls, no new server endpoints (auth is Firebase-hosted).
- **PII:** email addresses and passwords are personal data. Passwords are **never** handled by our
  code — they go directly to Firebase Auth via the SDK; we neither store nor log them. The email
  is already covered by `UserProfile` (`user-profile`, #7) and the retention/delete path (#19).
  This change adds no new persisted personal data of its own.

## Non-goals

- No app navigation shell or in-app screens (that is #16); on success this change simply hands off
  to the authenticated app.
- No email verification enforcement, MFA, or passwordless/magic-link (a magic-link option was
  explicitly deferred). No social providers beyond Google.
- No server-side auth changes — token verification, owner scoping, and the dev-auth bypass are
  untouched.
