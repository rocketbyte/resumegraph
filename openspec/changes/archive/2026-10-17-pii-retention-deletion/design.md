# Design — pii-retention-deletion

## Context

Personal data is spread across 12 Firestore collections, two Storage prefixes and Firebase
Auth, and it is sent to four processors: Google Cloud, Anthropic, Sentry and PayPal. The
standard this change meets is **GDPR / UK GDPR applied to every user globally**, with the
stricter local deadlines layered on top. The legal mapping is in `docs/data-protection.md`.
This document covers the engineering decisions.

## Decisions

### D1. One inventory, enforced by tests and by the type system

`libs/core/src/lib/retention.ts` exports `DATA_INVENTORY`, one entry per store:

```ts
{
  store: 'runs',                        // collection, 'storage:<prefix>', or 'auth'
  medium: 'firestore' | 'storage' | 'auth',
  holds: 'Resume text, answers, …',     // plain words, reused by the docs
  category: 'content' | 'account' | 'financial' | 'operational',
  basis: 'contract' | 'legitimate_interests' | 'legal_obligation',
  retention: { kind: 'until_deleted' }
           | { kind: 'ttl', hours: number, field?: string }
           | { kind: 'legal_hold', years: number }
           | { kind: 'not_retained' },
  on_account_deletion: 'erase' | 'legal_hold' | 'receipt',
}
```

The inventory is enforced in two places:

- **Type system.** `ErasableStore` is derived from the inventory entries marked `'erase'`,
  and the deletion use case takes a `Record<ErasableStore, Eraser>`. Adding an erasable store
  without a handler does not compile.
- **Tests.** An API spec reads every adapter's `COLLECTION` constant and every storage key
  prefix, and asserts that each appears in the inventory. A marketing spec asserts that the
  privacy policy names every processor in `PROCESSORS`.

The inventory is data, not configuration. It changes only through an OpenSpec change, so a
retention change is reviewed like any other behaviour change.

### D2. Retention schedule

| Store                                          | Holds                                            | Retention                                  | On account deletion |
| ---------------------------------------------- | ------------------------------------------------ | ------------------------------------------ | ------------------- |
| `runs`                                         | resume text, answers, result, presentation, name | until the owner deletes it                 | erase               |
| `cover_letters`                                | letters                                          | until deleted (cascades from its run)      | erase               |
| `career_profiles`                              | the career record                                | until deleted (self-service delete exists) | erase               |
| `pending_merges`                               | two resumes, briefly                             | **24 h TTL**                               | erase               |
| `users`                                        | email, names, locale                             | account lifetime                           | erase               |
| `usage`                                        | counts, credit balance                           | account lifetime                           | erase               |
| `process_failures`                             | ids, codes                                       | **30 d TTL**                               | erase               |
| `rate_limits`                                  | counts                                           | **≤ 2 h TTL**                              | erase               |
| `subscriptions`, `purchases`, `payment_events` | plan, amounts, provider refs                     | account lifetime **+ 10 y**                | legal hold          |
| `account_deletions`                            | uid, timestamps, counts                          | **3 y** after completion                   | receipt             |
| `storage:resumes/`                             | uploaded originals                               | **not retained** (1 d lifecycle sweep)     | erase               |
| `storage:exports/`                             | rendered PDFs                                    | **30 d** lifecycle                         | erase               |
| `auth`                                         | the sign-in identity                             | account lifetime                           | erase (last)        |

The legal hold is **stamped at deletion**: the eraser sets `expires_ttl = now + 10y` on the
financial records it keeps. Stamping at write time would expire a live account's records,
including a hand-granted plan that is never rewritten.

### D3. Deletion is immediate, final, and finished by the server

The state machine is kept in `account_deletions/{uid}`:

```
(requested) ──► pending ──► final_pass ──► completed
                  │  ▲            │  ▲
                  └──┘ (retry)    └──┘ (retry)
```

**First pass**, run by the request itself. Each step is idempotent:

1. `ledger.begin(uid)` writes a `pending` record (or returns the existing one).
2. `identity.suspend(uid)` revokes the refresh tokens and disables the user. No device can
   get a new token, and the person cannot sign back in mid-deletion.
3. If a subscription is live at a provider, `payments.cancelSubscription`, so nobody is billed
   for an account that no longer exists. **Deletion stops here on failure**: erasing first
   would leave a billing agreement nobody can reach from the app.
4. Every `erase` store, in inventory order. Content goes first and the account records last,
   so a failure midway leaves an account that still identifies whose data remains.
5. The legal-hold stamp on the financial records.
6. `identity.remove(uid)`.
7. The ledger moves to `final_pass`, due at `now + 65 min`.

**The final pass** runs in the sweep. It repeats steps 4–5 and then marks the record
`completed` with a 3-year TTL. It exists because Firebase ID tokens stay valid for up to an
hour after revocation. Verifying with `checkRevoked` on every request would add an Auth
lookup to every call. A single pass after the longest token lifetime closes the gap (a stale
tab's `GET /me` recreating `users/{uid}`, a request already in flight) for the price of one
scheduled run.

**Failure handling.** A failed step is reported with
`reportFailure(err, { process: 'account.delete', step, ownerId, retry: 'server' })`. The
ledger records the attempt and sets `due_at` with backoff (1 h, 2 h, 4 h, … capped at 24 h),
and the request answers `202 { status: 'scheduled', reference }`. The sweep retries. From the
person's point of view deletion was accepted either way: the app signs them out, and the
identity is already disabled.

**Recent sign-in.** `DELETE /me` refuses a token whose `auth_time` is older than 5 minutes
(`403 reauthentication_required`). Firebase requires the same of client-side deletion. A
borrowed unlocked laptop should not be one click away from erasing somebody's career record.

### D4. Uploaded originals are not stored

Nothing reads them, so data minimisation settles it. The routes extract text from the bytes
already in memory. A failed extraction is audited under `upload:<uuid>`, which names the
attempt without pointing at a file. The lifecycle rule deletes the originals already stored
within a day of being applied.

### D5. Exports are keyed under their subject

`exports/{owner}/{subjectId}/{hash}.pdf`. The content-hash cache still works, and a subject's
artifacts are one prefix, so run and letter deletion can remove them without tracking every
hash ever rendered. Objects under the old key shape expire through the 30-day lifecycle.

### D6. TTL fields are Timestamps, named `expires_ttl`

Firestore ignores TTL fields that are not Timestamps. The domain schemas keep their ISO-string
`expires_at`, which is what reads compare. The adapters add an `expires_ttl` Date beside it,
as `process_failures` already does. `firestore.indexes.json` declares one TTL override per
collection that has a TTL, and a test asserts the set matches the inventory.

### D7. The export is synchronous JSON

For one account the export is a few hundred KB, built from reads the API already does. A
queued, emailed archive would need email and a stored copy, which is a second copy of
everything to secure and expire. The response is
`Content-Disposition: attachment; filename="resumegraph-data-YYYY-MM-DD.json"` with
`Cache-Control: no-store`. It is rate limited (`data_export`, 5 per hour).

The format is versioned (`format: "resumegraph.personal-data/v1"`) and validated by a Zod
schema, so it stays machine-readable across releases as portability requires. It contains the
data the person provided and the data derived from it. Internal provider references stay
server-side, as they do in `PurchaseView`.

### D8. Observability and processors

Sentry and Cloud Logging hold only the uid (enforced by #24). Their retention (Sentry ≤ 90 d,
Cloud Logging 30 d) is the erasure mechanism, which the policy states. Anthropic retains API
inputs and outputs under its commercial terms, for up to 30 days, or not at all under
zero-data-retention (an operator request), and never trains on them. Firestore point-in-time
recovery is set to **7 days**, so erased data leaves the recovery window in 7 days. There are
no long-term exports of user collections.

### D9. Global baseline and deadlines

Every user gets access, rectification, erasure, portability, restriction and objection, and
can complain to their supervisory authority. Erasure and export are self-service and
immediate, which beats every statutory deadline. Requests that need a human (restriction,
objection, a copy in another form) are answered within **15 days**, which is LGPD's deadline
and the shortest in the regimes that apply. The minimum age is **16**, the highest GDPR
digital-consent age, which covers every other regime.

## Risks / trade-offs

- **A deletion that keeps failing.** The sweep retries it daily and reports every failure.
  The identity is already disabled, so the account is unreachable in the meantime. An
  operator sees the open `account.delete` failure in Sentry.
- **The final pass deletes data written after deletion.** Nobody can hold a valid token for a
  deleted uid once 65 minutes have passed, so nothing legitimate is lost.
- **A person signing in with Google again after deletion** gets a new uid. The final pass for
  the old uid cannot touch the new account.
- **Forfeited value.** Credits and the unused part of a paid period are forfeited, as the
  dialog and the terms say. Where local consumer law requires a pro-rata refund, the operator
  handles it by request. The terms say that too.
