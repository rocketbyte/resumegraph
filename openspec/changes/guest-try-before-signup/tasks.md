# Tasks — guest-try-before-signup

Order matters: the API gate (section 2) ships and is verified **before** the Anonymous provider is
enabled (section 8). Until then no anonymous token can exist in production.

## 1. Domain — `libs/core`

- [x] 1.1 `AccountRequiredError` (and its `account_required` code); `GUEST_LIMITS`
      (`source_additions: 1`, `session_days: 7`); `placeholderResumeName`; `GuestClaimRequestSchema` (`guest_token`)
- [x] 1.2 `FailureProcessSchema`: `guest.claim`, `guest.expire`; `DATA_INVENTORY`: `guest_sessions`
      (uid + timestamps, no content, retention 7 days, erased on account deletion)
- [x] 1.3 Ports: `RunStore.reassignOwner(run_id, from, to)`; `IdentityDirectory.isAnonymous(uid)`;
      `GuestSessionStore` (`touch`, `expired(page)`, `remove`)

## 2. The guest gate — `apps/api`

- [x] 2.1 `guestGate(identity)` in `auth.ts`: anonymous callers pass only the `GUEST_ROUTES`
      method + route-pattern allowlist (design D2); compose it in `composition.ts` for `owner` and
      `identity`; `onError` → `403 account_required`; add to `EXPECTED_OUTCOMES`
- [x] 2.2 App Check: anonymous callers are enforced in `monitor` as well as `enforce` (design D3)
- [x] 2.3 Tests: every registered route is either on the allowlist or refuses an anonymous caller
      (enumerated from the app's routes, so a new route fails the test until it is classified);
      allowlisted routes serve a guest; route-pattern matching cannot be widened by path or query

## 3. Guest operations and limits — `apps/api`

- [x] 3.1 A resume with no name on file starts with a placeholder name (design D5); tests for the
      guest case and account precedence
- [x] 3.2 One tailored resume per guest (reservation `ceiling`, released on failure) and three
      blank resumes; `429 guest_limit` before any model call
- [x] 3.3 Per-address limit (keyed hash of the front-end-appended address, never stored) and global
      daily guest tailoring budget, env-configurable; tests including a spoofed leading
      `X-Forwarded-For`
- [x] 3.4 Guest session marker: Firestore `GuestSessionStore` adapter; touched on a guest's first
      request; `DATA_INVENTORY` eraser entry wired
- [x] 3.5 `GET /usage` carries `guest: { tailor, blank }`; `availability()` answers
      `account_required` from it; export and billing routes resolve the caller first

## 4. Claim — `apps/api`

- [x] 4.1 `RunStore.reassignOwner` in the Firestore adapter and the memory store (owner-checked,
      single field update), with tests
- [x] 4.2 `POST /guest/claim` (design D6): verify the guest token with revocation, anonymous, < 1 h,
      different uid, non-anonymous caller; move ≤ 20 runs; `accountDeletion.request(guestUid)`;
      idempotent; reports `guest.claim`; tests for each refusal and for "counters never move"

## 5. Expiry — `apps/api`

- [x] 5.1 `IdentityDirectory.isAnonymous` in the Firebase Admin directory
- [x] 5.2 Guest expiry sweep (design D7): page expired sessions, re-check anonymity, delete or drop
      the marker; reports `guest.expire`; tests for both branches and a linked-while-sweeping race
- [x] 5.3 `guestExpirySweep` scheduled function in `main.ts` (hourly, `maxInstances: 1`);
      README retry table rows for `guest.claim` and `guest.expire`

## 6. Web — guest folder — `apps/web/src/guest`

- [x] 6.1 `session.ts`: anonymous session, guest status, linking, claim (built on `auth.ts` and
      `api.ts`, which stay unchanged apart from exporting `jsonRequest`)
- [x] 6.2 `LaunchScreen` and `LaunchPage`: `/try` (blank, with template), `/try/tailor`, and any
      other address (newest resume); the friendly blank-limit state; tests
- [x] 6.3 `GuestLayout` and `GuestApp`: the app's own tailoring, preview and editor screens at their
      own addresses, a floating bar, soft transitions; lazily loaded; tests
- [x] 6.4 `AppRoot`: guests and signed-out visitors at a guest entry get `GuestApp`; the launch screen
      from the first frame; after sign-up the full app at the same address; accounts at a guest
      entry go to the app's own start; tests

## 7. Web — account prompt and sign-up — `apps/web`

- [x] 7.1 `GuestSignUpDialog`: Google and email/password link; "already in use" → sign in → claim →
      reload; friendly errors; tests
- [x] 7.2 `features/billing/accountPrompt.ts`: the usage notice and the download menu offer an
      account where the guest layout provides one; no counts shown to a guest
- [x] 7.3 Messages in English and Spanish, written to the app's copy conventions
- [x] 7.4 `apps/marketing`: hero and closing buttons → `/try/tailor`; "Create my resume" and template
      cards → `/try`; tests

## 8. Rollout — operations

- [x] 8.1 `pnpm nx run-many -t test,typecheck,lint -p core agents api web`,
      `tsc -b apps/web/tsconfig.spec.json`, `nx format:check`
- [ ] 8.2 Deploy with the Anonymous provider disabled; verify an anonymous token from the emulator
      is refused on a non-allowlisted route against the deployed build
- [ ] 8.3 Enable App Check for Firebase Authentication; set `CVGS_APP_CHECK` to at least `monitor`
- [ ] 8.4 Enable the Anonymous provider; set `VITE_GUEST_MODE=1`; watch guest tailoring counts and
      `guest.*` failures for a week
