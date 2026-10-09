## Context

Today the app has one gate: `AppRoot` renders `AuthPage` for anyone signed out, and the API's
identity resolver (`createFirebaseIdentityResolver`) accepts any valid Firebase ID token. The landing
page's "start" calls to action already point at `/resumes?start=1&template=…`, which opens the
new-resume dialog (blank or upload) once signed in.

The pieces a guest flow needs mostly exist:

- `POST /runs/blank` creates an empty document — but refuses with `no_name_on_file` when neither the
  career profile nor the account has a name, which is always true for a guest.
- `POST /intake/resume` + `POST /runs/import` read an uploaded PDF and structure it with one
  extractor-tier call, metered as a `source_addition` (reserved before the call, released on failure)
  and rate-limited per account (`extract`).
- `makeAccountDeletion(...).request(uid)` erases every store in `ERASABLE_STORES`, suspends and then
  removes the identity, and leaves a content-free receipt.
- App Check is wired (`off | monitor | enforce`) but defaults to `off` in production.

Firebase anonymous accounts are a first-party feature: `signInAnonymously()` yields an ordinary ID
token whose `firebase.sign_in_provider` is `anonymous`, and `linkWithCredential` / `linkWithPopup`
attach a password or Google credential to **the same uid**.

The important consequence: **the moment the Anonymous provider is enabled, every existing route would
accept a guest as a full account**, because nothing checks the provider. The gate is therefore the
heart of this change, and it must land before the provider is switched on.

## Goals / Non-Goals

**Goals:**

- A visitor can start blank or upload one resume and edit it with no sign-up.
- The server, not the client, decides what a guest may do — default deny, explicit allowlist.
- Sign-up continues the visitor's flow on the same document, including the action that asked them
  to sign up.
- A guest's personal data is held for at most 7 days unless they create an account.
- Worst-case guest spend is bounded by configuration, not by attacker behaviour.

**Non-Goals:** as listed in the proposal — no guest tailoring, export, cover letters, translation,
career profile or billing; no browser-only mode; no allowance transfer.

## Decisions

### D1. Firebase anonymous accounts, not a custom ephemeral token

The guest identity is a Firebase anonymous account. Its ID token is short-lived (one hour), signed
by Google, verified by the existing resolver, and refreshed by the SDK. Linking keeps the uid, so
documents need no migration in the common case.

_Alternatives:_ a server-minted signed guest token (JWT/HMAC) — re-implements expiry, rotation,
revocation and refresh that Firebase already provides, and makes "continue after sign-up" a data
migration every time; a browser-only draft — needs an offline editor and still needs the server to
read the PDF.

### D2. Guest gate in the identity path, allowlist by route pattern

`createFirebaseIdentityResolver` returns `sign_in_provider`. `guestGate(identity)` (in
`apps/api/src/auth.ts`, composed in `composition.ts` around whatever resolver is configured, so tests
that override the identity exercise it) throws `AccountRequiredError` when the caller is anonymous
and the request's **method + matched route pattern** is not in `GUEST_ROUTES`. `onError` maps it to
`403 { error: 'account_required' }`; it is an expected outcome, never reported. Every route resolves
its caller through `deps.owner` / `deps.identity`, so one wrapper covers them all, and a route added
later is closed to guests until someone adds it on purpose. Routes that answered "not configured"
before resolving the caller (export, billing) now resolve it first, so the refusal is uniform.

Allowlist: reading `/me`, `/usage`, the guest's runs, a run's job, its languages, `/cover-letters`
and `/career-profile` (empty for a guest); `PATCH /me`; `POST /runs/blank`; `POST /intake/resume`
and `POST /intake/job`; `POST /runs`, `POST /runs/:id/answers` and `POST /runs/:id/retry` (the one
tailored resume); `PUT /runs/:id/presentation`, `/name` and `/archive`. Not deleting, importing,
exporting, translating, letters, the career profile's writes, billing or account export.

`app.spec`-style enumeration in `guest.spec.ts` sends a guest request to every registered route and
fails unless each is allowlisted or refused — the test that found the export and billing ordering.

### D3. App Check is mandatory for guests whenever it is configured

Accounts keep the global `CVGS_APP_CHECK` mode. For an anonymous caller, `monitor` behaves as
`enforce`: no valid App Check token, no guest request. In `off` (local development) nothing changes.
Guests are the population a bot would impersonate, so they get the strict mode first, without waiting
for the whole app to switch.

### D4. Guest limits: per account, per network, and a global budget

- **One tailored resume per guest account**: `POST /runs` (and its retry) reserves against a
  `ceiling` of `GUEST_LIMITS.tailored_resumes` (1) passed to `UsageMeter.reserve`, checked inside the
  reservation's own transaction so concurrent requests cannot both pass; released when analysis
  fails, as for any account.
- **Three blank resumes per guest**: `POST /runs/blank` counts the guest's scratch documents
  (`GUEST_LIMITS.blank_resumes`).
- **Per network**: guest uploads and tailoring count against the client address — the last
  `X-Forwarded-For` hop, the one Google's front end appends — keyed as a truncated
  `HMAC-SHA256(CVGS_GUEST_ADDRESS_KEY, address)`, never stored raw. Default 10 an hour. Without the
  key, guest uploads and tailoring are refused (fail closed).
- **Global daily budget**: `CVGS_GUEST_RUNS_PER_DAY` (default 100) caps guest tailored resumes
  across the service; accounts are metered separately and unaffected.
- `GET /usage` adds `guest: { tailor, blank }` — yes/no, never counts — and `availability()` in
  `libs/core` answers `account_required` from it, so every screen that already gates on
  availability gates a guest correctly with no guest-specific code.

Worst-case daily guest model spend is `CVGS_GUEST_RUNS_PER_DAY × one tailored resume` (three model
calls), independent of attacker behaviour.

### D5. A resume with no name on file starts with a placeholder

A guest has no account name and no career profile, and the resume schema requires a name. Rather
than asking for one before anything happens, `POST /runs/blank` (and an import whose file yields no
name) falls back, after the career profile's and the account's name, to a placeholder — "Your
Name", or "Tu Nombre" for a Spanish account — shown at the top of the page, where it is the first
thing edited. This replaces the earlier rule that refused a nameless blank resume; the risk it
guarded against (a placeholder reaching a screening system) is small, because the name is the most
visible line of the document and exporting needs an account.

### D6. Signing up keeps the guest where they are

**Link (common case).** "Save my resume" (and every limit) opens one sign-up prompt that links a
Google or email/password credential to the anonymous user. The uid is unchanged; the token is
refreshed; `AppRoot` — re-rendered by `onIdTokenChanged` — now sees an account and renders the full
app **at the same address**, so the screen the guest was on simply gains the app around it. Nothing
waits in storage and nothing replays.

**Claim (the email or Google account already exists).** Linking fails with "already in use"; the
prompt reads the guest's ID token first, signs in to the existing account, and calls
`POST /guest/claim` with the account token as bearer and the guest token in the body. The server
verifies the guest token with revocation, requires it anonymous, under an hour old, a different uid,
and a non-anonymous caller; moves at most 20 runs with `RunStore.reassignOwner` (owner-checked, one
transaction each); then `accountDeletion.request(guestUid)` erases the rest and revokes the guest.
Documents move; counters and credits never do. A replay moves nothing. Signing in to the existing
account swaps in the full app before the claim lands, so the prompt reloads once the claim succeeds.

### D7. Guest data expires after 7 days

On a guest's first allowed write, the API upserts `guest_sessions/{uid}` with `created_at` and
`expires_at = created_at + 7 days` (uid and timestamps only). A scheduled function, `guestExpirySweep`
(hourly, `maxInstances: 1`), queries sessions past `expires_at` in pages, **asks the identity
directory whether the uid is still anonymous** (a new `IdentityDirectory.isAnonymous(uid)`), and:

- still anonymous → `accountDeletion.request(uid)` (full erase + identity removal), then deletes the
  marker;
- linked since → deletes the marker only; the account is now ordinary.

Re-checking the identity at sweep time, rather than trusting a flag the client set, means a sign-up
racing the sweep can never lose an account's data. Firebase's own anonymous-account cleanup may be
enabled as a backstop but is not relied on.

The 7-day window is visible to the guest before they start and in the guest banner.

### D8. Web: guest pages in their own folder, the app's own screens

Everything guest-facing lives in `apps/web/src/guest/`, a lazily loaded chunk an account never
downloads:

- `session.ts` — the anonymous session, guest status, linking and the claim (built on `auth.ts` and
  `api.ts`; the app's auth helper is unchanged).
- `LaunchScreen.tsx` — the launch screen (brand, a page drafting itself, one line), dependency-light
  so `AppRoot` shows it from the first frame at a guest entry and while the chunk loads.
- `LaunchPage.tsx` — starts the session and goes where the visitor asked: a new blank resume, the
  tailoring flow, or the newest resume; at the blank limit, a friendly way on.
- `GuestLayout.tsx` — the providers the app's screens need, a floating bar (tailor, new resume, save)
  that leaves each screen its whole window, and the account prompt.
- `GuestApp.tsx` — routes: `/try`, `/try/tailor`, and the app's own `/resumes/new`,
  `/resumes/:id/interview`, `/resumes/:id` and `/resumes/:id/editor` inside the layout.
- `GuestSignUpDialog.tsx`, `guest.css`, `launch.css`.

The app itself gains two seams and nothing else: `AppRoot` renders `GuestApp` for a guest or a
signed-out visitor at a guest entry, and `features/billing/accountPrompt.ts` — a context only the
guest layout provides — lets the existing usage notice and download menu offer an account where
they would otherwise offer a plan. The preview and editor lazy routes moved to
`routes/documentRoutes.ts` so the shell and the guest pages share one definition.

The landing page's buttons point at `/try/tailor` (hero, closing) and `/try` (create, and every
template card with `?template=`).

### D9. Errors and reporting

- `AccountRequiredError` (expected outcome — added to `EXPECTED_OUTCOMES`, never reported): `403`.
- Claim failures report with process `guest.claim` (retry: `resend` — only the app holds the guest token), expiry failures with
  `guest.expire` (retry: `server`), both added to `FailureProcessSchema` and the README retry table.
  Records hold uids and counts only.
- Spans carry the uid only; no guest token, name or address ever appears in a span, log or report.

## Risks / Trade-offs

- [Enabling the Anonymous provider before the gate ships opens every route to guests] → the provider
  is enabled only after the gate is deployed and verified; a deploy-time test asserts that an
  anonymous token is refused on a non-allowlisted route.
- [Bot farms creating anonymous accounts to spend extraction] → Firebase per-IP sign-up quota, App
  Check required for guests, per-address limit, one upload per guest, and a global daily budget
  that bounds total spend.
- [Personal data held for people who never consent to an account] → 7-day hard deletion, disclosure
  before starting, guest can delete documents at any time, no data shared with any new processor.
- [A guest clears their browser and loses their work] → stated up front; the work is erased at 7 days
  regardless.
- [Linking races the expiry sweep] → the sweep re-checks the live identity before erasing.
- [`X-Forwarded-For` spoofing] → only the hop appended by Google's front end is used; a spoofed
  leading value cannot change it. Even if bypassed, the global budget still bounds spend.
- [Shared networks (offices, universities) hit the per-address limit] → the limit only affects guest
  uploads; signing up removes it.

## Migration Plan

1. Ship the API gate, guest limits, claim endpoint, session marker and sweep with the Anonymous
   provider **disabled**. No behaviour changes for accounts.
2. Ship the web guest flow behind `VITE_GUEST_MODE` (off).
3. Enable App Check for Firebase Authentication; confirm `CVGS_APP_CHECK` is at least `monitor`.
4. Enable the Anonymous provider in Firebase Authentication; turn `VITE_GUEST_MODE` on.
5. Watch guest extraction counts and `guest.*` failures for a week.

**Rollback:** turn `VITE_GUEST_MODE` off and disable the Anonymous provider. Existing guest tokens
stop refreshing within an hour; the sweep still erases their data on schedule.

## Open Questions

- Should the marketing site's "start" buttons say "No sign-up needed" once this ships? (Copy only;
  separate change.)
- Is 500 guest uploads a day the right initial budget? It is configuration and can move without a
  deploy of code.
