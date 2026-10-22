# pii-retention-deletion

## Why

The product holds a person's resume, their employment history, the answers they gave about
it, and everything written from them. It is offered worldwide. Today:

- **Nothing states how long any of it is kept**, and nothing enforces it except three TTLs
  (`rate_limits`, `process_failures`, `pending_merges`). One of those three does not actually
  work: `pending_merges.expires_at` is an ISO string, Firestore TTL deletes only on Timestamp
  fields, and no TTL policy is declared for the collection. So a proposal holding **two full
  resumes** is hidden from reads but kept indefinitely.
- **There is no way to delete an account.** The Preferences danger zone opens a dialog that
  says deletion is unavailable, and the privacy policy tells people to email a mailbox.
- **Deleting a document leaves files behind.** `DELETE /runs/:id` removes the run and its
  letters. It does not remove the PDFs rendered from them (`exports/{owner}/…`), because those
  are keyed by a content hash and nothing links them to the run.
- **Every uploaded original is stored and never read again.** `/intake/resume` and
  `/career-profile/sources` write the uploaded bytes to `resumes/{owner}/…`. No route, adapter
  or client reads them back (the web client ignores `resume_ref`). The file is pure liability.
- **There is no way to get a copy of your data.** Access and portability are rights in the EU,
  UK, Brazil, California, Canada and most other places this product can be used.

A product sold globally has to meet the strictest regime it is used under. That is GDPR / UK
GDPR, with LGPD (Brazil) tighter on response times. This change applies that standard to every
user, wherever they live, rather than maintaining per-jurisdiction behaviour.

## What Changes

- **A data inventory in `libs/core`** (`DATA_INVENTORY`). Every store that holds data about
  an account, whether a Firestore collection, a Storage prefix or the identity record, gets one
  entry. The entry says what the store holds, its category, its retention rule, its legal basis
  and what account deletion does to it. It is the single source of truth. Tests assert that
  every Firestore collection an adapter writes is in it, and that account deletion has a
  handler for every store it marks for erasure, so a new store cannot ship without declaring
  its retention. Third-party processors (`PROCESSORS`) are listed beside it.
- **Retention is enforced by the platform, not by hope**:
  - `pending_merges` gains `expires_ttl` (a Timestamp), and a TTL policy is declared. Reads
    keep refusing expired proposals.
  - `firestore.indexes.json` declares every TTL policy the inventory names.
  - A **bucket lifecycle** file (`storage.lifecycle.json`) is committed and applied by a
    script. `exports/` objects are deleted 30 days after creation, and anything under
    `resumes/` after 1 day, which sweeps the originals already stored.
- **Uploaded originals are no longer stored.** Both upload routes extract the text in memory
  and discard the bytes. `resume_ref` leaves the intake response. A failed extraction is still
  reported and audited, under a generated upload id.
- **Deleting a document deletes what was rendered from it.** Export objects are keyed under
  their subject (`exports/{owner}/{run or letter id}/{hash}.pdf`). Deleting a run removes the
  prefix for the run and for each of its letters. Deleting a letter removes the letter's prefix.
- **Self-service account deletion**: `DELETE /me`.
  - It requires a **recent sign-in** (≤ 5 minutes), and the app re-authenticates first.
  - It suspends the identity (revokes refresh tokens and disables the user), cancels a live
    subscription at the provider, and erases every store the inventory marks for erasure.
  - It puts the financial records it must keep on a **10-year** legal hold, and deletes the
    identity **last**.
  - Progress is recorded in an `account_deletions` ledger that holds no content, so a
    deletion that fails partway is finished by the server rather than abandoned.
  - An hourly scheduled function finishes pending deletions. It also makes a **final pass**
    once every ID token issued before the deletion has expired, so a stale tab cannot leave
    data behind.
  - Once a deletion is requested it is final: there is no grace period and no undo.
- **Self-service data export**: `GET /me/export` returns one versioned JSON document with
  everything held about the account. That covers the profile, every document with its
  resume, answers, result and presentation, every cover letter, the career record, usage, the
  subscription and the purchases. The export is rate limited.
- **The app**: the Preferences danger zone gains "Download your data" and a working "Delete
  account" dialog. The dialog states exactly what is erased, what is kept and why, and that
  credits and the rest of a paid period are forfeited. It offers the export first, asks the
  person to type their email address, and re-authenticates them (Google popup, or password)
  before deleting.
- **Legal and policy**:
  - `docs/data-protection.md` is the internal data-protection policy. It covers the record of
    processing, legal bases, the retention schedule, processors and international transfers,
    how data-subject requests are handled and how fast, breach response, special-category and
    minors handling, and the operator's non-code obligations.
  - The public privacy policy (EN and ES) is rewritten to describe the new present state. That
    includes the retention schedule, the rights every user has and how to use them in-product,
    the legal bases, international transfers, the minimum age, and how to complain to a
    supervisory authority.
  - The terms (EN and ES) gain what deleting an account does to credits and subscriptions,
    and the minimum age.
- **Inventory for observability**: Sentry events and Cloud Logging entries are listed as
  processor-side stores with their retention (≤ 90 and 30 days). They carry only the uid,
  already enforced by `sentry-observability`, and are not erased individually. The policy
  says so.

## Non-goals

- **Inactive-account expiry.** Deleting an account nobody has used in 24 months needs a notice
  sent before it happens, and the product has no transactional email. It is planned as
  `inactive-account-expiry` (#97), which depends on this change's deletion machinery. Until
  then the policy states plainly that data is kept until the owner deletes it.
- **A grace period or undo for account deletion.** Immediate, final deletion is the stronger
  privacy position and has no scheduled half-state to secure. Accidents are prevented by the
  export offer, the typed email and the recent sign-in.
- **Per-jurisdiction behaviour** (a separate CCPA flow, geo-detected consent banners). Every
  user gets the GDPR-level rights. The product sells no data and uses no advertising or
  tracking cookies, so there is no opt-out to offer.
- **Erasing individual Sentry events or log lines.** They carry an opaque uid and no content,
  and they age out. Deleting them per user would need an API credential in the runtime for no
  privacy gain.
- **Exporting failure records, rate-limit counters or merge proposals.** Operational records
  holding ids and counts, or proposals that expire within a day, are listed in the policy and
  omitted from the export by design.
- **Customer-managed encryption keys.** Google's default encryption at rest and in transit
  meets the standard for this data. The policy documents the choice.
- **Changing the global resume screen's "no export" rule** (`global-resume`, #40). That rule
  is about sending the career record to employers as a document. The account data export is a
  machine-readable copy for the owner under their access right. It lives in Settings, is
  labelled as such, and is not a resume.

## Impact

- **Capabilities introduced:**
  - `data-retention`: the inventory, TTL and lifecycle enforcement, the rule that originals are
    not retained, and the cascade from documents to their artifacts.
  - `account-deletion`: `DELETE /me`, the ledger, the sweep and the final pass.
  - `personal-data-export`: `GET /me/export`.
- **Capabilities modified:** `resume-intake` (originals are no longer stored, and `resume_ref`
  is removed). `marketing-site` gains requirements: the privacy policy states the retention
  schedule and rights, and the terms state what deletion does.
- **Adapter ownership (this change owns):**
  - `IdentityDirectory` → Firebase Auth Admin adapter (suspend, delete).
  - `DeletionLedger` → Firestore `account_deletions`.
  - `FinancialRecordHold` → Firestore (stamps the legal-hold TTL on the financial records).
  - The owner-wide erase methods added to the existing ports (`removeAllForOwner` on
    `RunStore`, `CoverLetterStore`, `PendingMergeStore` and `FailureLog`, `remove` on
    `ProfileStore`, `deletePrefix` on `ResumeFileStore`, and `forget` on `RateLimiter`). Those
    are implemented here in the adapters owned by #6, #9, #18, #41, #94 and #96, as the ROADMAP
    ownership table already assigns ("deletion added to (28)").
- **API:** `DELETE /me`, `GET /me/export`, a new retryable process `account.delete`
  (retry `server`) and a new rate-limited work `data_export`. There is one new scheduled
  function, `accountDeletionSweep` (hourly, a few cents a month in Cloud Scheduler).
- **Cost:** **Zero LLM spend.** Deletion and export are reads and deletes proportional to the
  account's own documents.
- **PII:**
  - _Retention._ Every store's retention is now stated and enforced (see the inventory).
  - _Deletion._ Account deletion erases resume text, answers, results, presentations, cover
    letters, the career record, pending proposals, the profile, usage, failure records, rate
    counters, stored files and the identity.
  - _What survives._ Purchases, the subscription record and payment events survive under a
    legal obligation, keyed only by the now-orphaned uid, holding no name, contact or payment
    instrument, and expiring 10 years after deletion. The deletion receipt holds the uid,
    timestamps and counts, and expires 3 years after completion.
  - _Less collected._ Uploaded originals are no longer stored at all.
  - _The export._ It is produced on request, streamed to the owner and not stored.
- **Operator tasks (not code):**
  - Apply the bucket lifecycle.
  - Deploy the TTL policies.
  - Set Firestore point-in-time recovery to 7 days, with no long-term backups of user
    collections.
  - Sign the processors' DPAs and request Anthropic zero-data-retention.
  - Keep `privacy@` monitored.
  - Name the operating entity, and decide on EU/UK representatives. These are listed in
    `docs/data-protection.md` §10.

## Open questions for the owner

1. **Operating entity and jurisdiction.** The controller named in the policy and the
   financial-records period (10 years is the longest common requirement, from Germany, France
   and Italy) depend on where the business is incorporated. Both are marked in the documents.
2. **Legal review.** The policy text is drafted from what the system actually does and meets
   the recognised standards. It has not been reviewed by counsel and should be before launch.
