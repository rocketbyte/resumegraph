## Why

Every path from the landing page ends at a sign-up form before the visitor has seen the product do
anything for them. Someone who clicks "Start a resume" or picks a template is asked for an account
first, and many leave there. Letting a visitor start a blank resume or upload their own, and edit it
in a real template, before asking them to sign up shows the product's value at the moment they are
most interested — and the account is asked for when they want to keep or download what they made.

## What Changes

- The landing page's buttons open the app with no sign-up: **"Create my resume"** (and every template
  card) goes to `/try`, which shows a launch screen and opens the editor on a blank resume;
  **"Match my resume"** goes to `/try/tailor`, the tailoring flow.
- The visitor works as a **guest**: a Firebase anonymous account, whose ID token is the same
  short-lived, signed token every account uses. No custom token is minted.
- A guest can make **one tailored resume** (upload, posting, interview) and **up to three blank
  resumes**, edit them and switch templates, using the app's own screens in a standalone guest layout.
  A guest cannot download, delete, translate, write cover letters or use the career profile, and is
  never shown a quota — reaching a limit is told kindly, with an offer to create a free account to
  keep creating resumes and keep their documents in one place.
- Sign-up **upgrades the same account** (Firebase linking), so the full app appears around the screen
  the guest was on. If the email or Google account already exists, the guest's documents are
  **moved** into it by a server-side claim that proves possession of both.
- **Server-enforced, default-deny:** an anonymous caller reaches only an explicit allowlist of
  routes; everything else answers `403 account_required`. Guests must present App Check whenever it
  is configured; uploads and tailoring are limited per network address (keyed hash, never stored)
  and tailoring by a global daily budget.
- **Guest data expires after 7 days** unless the visitor signs up, through the existing
  account-deletion eraser.

## Capabilities

### New Capabilities

- `guest-access`: guest sessions — what a guest may do, the server allowlist, guest limits and abuse
  controls, continuing an action after sign-up, linking and the claim for an existing account, guest
  data retention and the expiry sweep.

### Modified Capabilities

- `authentication`: the API accepts an anonymous Firebase identity, but only on the guest allowlist;
  everywhere else an anonymous token is refused as `account_required` rather than treated as an
  account. The web auth helper gains anonymous sign-in and account linking.
- `auth-experience`: a signed-out visitor at the start address is shown the new-resume choice rather
  than the sign-in form, and a guest's sign-up prompt continues the action that raised it.

## Non-goals

- **Cover letters, translation, export or deletion before sign-up**, and more than one tailored
  resume.
- **A browser-only, offline guest mode.** The editor and extraction stay server-side; a guest's work
  lives under their anonymous account like any other account's.
- **Carrying a guest's allowance into an account.** Linking keeps the same account, so nothing moves;
  a claim moves documents only, never counters or credits.
- **Guest access to the career profile or the library across devices.** A guest session belongs to
  one browser; signing up is how work follows the person.
- **Changing what an account receives on sign-up** (plans, free grants) — unchanged.

## Impact

- **PII:** a guest's uploaded resume text and their edits are personal data held **before** consent
  to an account. Retention: **7 days from the guest session's start**, then hard-deleted by the guest
  sweep through the existing eraser (`ERASABLE_STORES`). Delete path: the guest can delete each
  resume as usual; signing up makes the data ordinary account data under the existing retention and
  deletion. A new `guest_sessions` store (uid and timestamps only, no personal content) is declared
  in `DATA_INVENTORY`. The client network address is never stored; rate-limit keys use a keyed hash.
- **Cost:** at most one tailored resume per guest (three model calls), bounded additionally by a
  per-address limit and a global daily budget (`CVGS_GUEST_RUNS_PER_DAY`, default 100). No
  translation or cover-letter call is reachable by a guest.
- **apps/api:** guest gate in the identity path; placeholder name for a resume with none on file;
  guest caps on `POST /runs` (one tailored resume) and `POST /runs/blank` (three); per-address and
  daily guest limits; guest flags on `GET /usage`; `POST /guest/claim`; guest-session marker; guest
  expiry sweep (scheduled function); export and billing routes resolve the caller first; new error
  branches in `onError`; `guest.claim` and `guest.expire` failure processes.
- **apps/web:** a lazily loaded `src/guest/` folder (launch screen and page, guest layout and
  router, sign-up dialog, session helpers) that mounts the app's own tailoring, preview and editor
  screens; `AppRoot` routes guests to it; an `accountPrompt` context lets the usage notice and the
  download menu offer an account; the document lazy routes are shared with the shell.
- **libs/core:** `AccountRequiredError`, `GuestLimitError`, `GUEST_LIMITS`, guest flags on the usage
  view and the `account_required` availability reason, the claim schema, `placeholderResumeName`,
  the `guest_sessions` inventory entry, new failure processes, and one method each on `RunStore`,
  `IdentityDirectory` and an optional `ceiling` on `UsageMeter.reserve`.
- **apps/marketing:** the hero and closing buttons open `/try/tailor`; "Create my resume" and every
  template card open `/try`.
- **Operations:** enable the Anonymous provider in Firebase Authentication; keep Firebase's per-IP
  anonymous sign-up quota at its default or lower; enable App Check enforcement for Authentication
  before advertising the guest flow.
- **Adapter ownership:** no new adapter. Two existing ports gain one method each, implemented in
  their existing adapters: `RunStore.reassignOwner` (Firestore `RunStore`, owned by `runs-api`) for
  the claim, and `IdentityDirectory.isAnonymous` (Firebase Admin identity directory, owned by
  `pii-retention-deletion`) for the expiry sweep. Guest data is erased by the existing
  account-deletion eraser.
