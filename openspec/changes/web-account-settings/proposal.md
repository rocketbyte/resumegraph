# Proposal: web-account-settings

## Why

Settings is four small panels that only _read_: an email, a plan id, a quota line, a theme toggle.
Nothing about the account can be changed there, and the plan panel cannot answer the two questions
a paying user actually has — what does my plan include, and what am I paying?

The gap is in the data as much as the screen. `UserProfile` is `{ uid, email, created_at }`, so the
app has no name for the person it is writing resumes for; the sidebar derives "Ada Lovelace" from
the local-part of an email address. `PLAN_LIMITS` maps a plan id to a run cap and stops there — no
plan name, no price, no statement of what the plan includes.

This change makes the account editable and the plan legible. It deliberately stops short of taking
money: the payment provider will be **PayPal** (subscriptions _and_ one-time payments), and no
provider work belongs in a change about the profile screen.

## What Changes

- **MODIFIED** `user-profile` (owner #7): `UserProfile` gains optional `first_name` and
  `last_name` (personal data), and the API gains an owner-scoped `PATCH /me` to set them. `uid`,
  `email`, and `created_at` remain server-owned and are not writable by the client.
- **MODIFIED** `billing-plans` (owner #8): the plan catalog gains display metadata per plan —
  name, price, billing cadence, and the list of what the plan includes — as data alongside the
  existing run limit. The listed inclusions SHALL describe capabilities the product actually has.
- **MODIFIED** `user-preferences` (owner #16): the Preferences screen becomes **Account
  Settings** — a profile card (first name, last name, email, Save Changes), a plan card (current
  plan, price, inclusions, quota used of limit), and a payment section that states plainly that
  billing is not yet connected. Appearance, session, and the delete-account affordance are
  unchanged.

## Impact

- **Owner:** owns no capability. Modifies three, each named above with its owning change. One new
  endpoint (`PATCH /me`), no new collection, no new port, no new adapter — names live on the
  existing `profiles` document behind the existing `ProfileStore`.
- **Cost:** **zero change to LLM spend.** No prompt, node, call site, or model-output field is
  touched. `PATCH /me` is a single Firestore write; the plan catalog is a constant.
- **PII:** `first_name` and `last_name` are personal data — a name the user typed, stored on the
  profile document that already holds their email. Both are optional, owner-scoped on read and
  write, length-capped, and never listed cross-user. **Retention/delete impact:** none beyond what
  exists — they live on the `profiles/{uid}` document already covered by `pii-retention-deletion`
  (#22), so account deletion removes them with the rest of the profile. No new store, no new
  key, no new export path.
- **Money:** none moves. Prices in the catalog are **display data**, and the plan-change and
  payment controls render as disabled with an honest state rather than as buttons that lie. The
  metering gate (#8) is untouched: quota still governs runs, and `free` remains the default plan.

## Non-goals

- **No payment provider.** PayPal subscriptions and one-time payments are a separate change, and
  nothing here is shaped around Stripe (whose adapter remains metering-only) or any other
  provider. Plan changes, cancellation, invoices, and payment methods are all deferred to it.
- **No avatar.** No photo upload, no avatar storage, no camera affordance — the existing derived
  initials stay. It is personal data with its own storage and retention story, and it can wait for
  a change that wants to tell that story.
- **No email change.** The address is the authentication identity: changing it is a Firebase Auth
  operation with re-authentication and verification of its own, not a profile field write. It is
  displayed, not edited.
- No password change, no MFA, no session list, no notification preferences.
