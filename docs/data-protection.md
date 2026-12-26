# Data protection and retention

This is the internal data-protection policy for Resume Graph: what personal data the product
holds, why, for how long, who receives it, and how people's rights over it are honoured. The
public [privacy policy](../apps/marketing/privacy/index.html) says the same things to users.
When the two disagree, the code is right and both documents are wrong.

Introduced by `pii-retention-deletion` (#28). Changing anything below is an OpenSpec change.

> **Status:** drafted from what the system actually does. It meets the recognised standards
> listed in §1, but **it has not been reviewed by counsel**. Items that need the operating
> entity's decision are marked **[OWNER]** and collected in §12.

## 1. The standard we meet

The product is offered worldwide. We apply **one standard to every user**: the GDPR / UK GDPR
baseline, tightened wherever another regime is stricter.

| Regime                                   | Where                              | What it adds to the baseline                                                                                         |
| ---------------------------------------- | ---------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| GDPR / UK GDPR                           | EU, EEA, UK                        | The baseline: lawful basis, minimisation, storage limitation, the rights, transfer safeguards, 72-hour breach notice |
| LGPD                                     | Brazil                             | **15-day** answer to access requests. We adopt it for everyone.                                                      |
| CCPA / CPRA                              | California                         | "Do not sell or share". We sell and share nothing, so there is no opt-out to offer.                                  |
| PIPEDA / Law 25                          | Canada                             | Accountability and breach records. Covered by §9 and §10.                                                            |
| APPI, Australian Privacy Act, PDPA, DPDP | Japan, Australia, Singapore, India | Covered by the baseline plus the transfer disclosure                                                                 |

We use no advertising, no tracking cookies and no third-party analytics, so no consent banner
is needed anywhere. The app stores only what sign-in and the user's own preferences require.

## 2. Roles

- **Controller:** the operating entity of Resume Graph. **[OWNER]** Name it, with its address,
  in the privacy policy.
- **Processors:** Google Cloud / Firebase, Anthropic, Sentry and Umami. Each processes on our
  instructions under its data processing agreement (DPA).
- **Independent controller:** PayPal, for the payment data the buyer gives PayPal directly.
- **Privacy contact:** `privacy@resumegraph.io`. It must exist and be monitored before launch.
  **[OWNER]**

## 3. Record of processing

| Purpose                                    | Data                                                                    | Data subjects | Legal basis                                    | Recipients              |
| ------------------------------------------ | ----------------------------------------------------------------------- | ------------- | ---------------------------------------------- | ----------------------- |
| Produce tailored resumes and cover letters | Resume text, postings, answers, the career record, generated documents  | Users         | Contract (Art. 6(1)(b))                        | Google Cloud, Anthropic |
| Run the account                            | Email, names, language, sign-in identity, usage                         | Users         | Contract                                       | Google Cloud            |
| Take payment                               | Plan, amounts, dates, provider references                               | Buyers        | Contract, then legal obligation (Art. 6(1)(c)) | Google Cloud, PayPal    |
| Keep the service secure and reliable       | Account id, request counts, failure codes, error traces without content | Users         | Legitimate interests (Art. 6(1)(f))            | Google Cloud, Sentry    |
| Prove a deletion happened                  | Account id, timestamps, counts                                          | Former users  | Legal obligation (accountability)              | Google Cloud            |

**Content supplied about third parties.** Resumes name former employers and sometimes
colleagues or referees. That is incidental to the candidate's own purpose. The terms forbid
uploading another person's resume without their agreement.

**Special-category data** (GDPR Art. 9) is not requested and not needed. A resume or an answer
can still carry it: a health-related gap, a photo, a religious affiliation. The policy asks users
to leave it out. Anything they include is processed only to produce their own documents, and is
deletable at any time. **[OWNER]** Run a data protection impact assessment (DPIA) before launch:
large-scale processing of employment histories with a language model is the kind of processing
supervisory authorities expect one for. §4, §5 and §8 of this document are most of its content.

**Automated decisions:** none with legal or similarly significant effect (Art. 22). The product
drafts a document, and the person decides what to do with it.

## 4. Retention schedule

The source of truth is `DATA_INVENTORY` in `libs/core/src/lib/retention.ts`. The table below
restates it.

| Store                                          | Holds                                                                                  | Retention                                       | Enforced by                                     | On account deletion                |
| ---------------------------------------------- | -------------------------------------------------------------------------------------- | ----------------------------------------------- | ----------------------------------------------- | ---------------------------------- |
| `runs`                                         | resume text, posting, answers, result, design, name                                    | until the owner deletes it                      | owner delete / account deletion                 | erased                             |
| `cover_letters`                                | letters                                                                                | until deleted; deleted with their run           | owner delete / cascade                          | erased                             |
| `applications`                                 | tracked jobs: role, company, stage, posting, salary                                    | until the owner deletes it                      | owner delete / account deletion                 | erased                             |
| `application_activity`                         | stage changes and notes on each application                                            | until deleted; deleted with its application     | owner delete (cascade) / account deletion       | erased                             |
| `career_profiles`                              | the career record                                                                      | until deleted                                   | owner delete (self-service)                     | erased                             |
| `resume_versions`                              | each resume in every language it was translated to                                     | until the owner deletes the resume              | owner delete (cascade) / account deletion       | erased                             |
| `calendar_connections`                         | the Google calendar's name, the access granted (encrypted), dismissal markers (hashes) | until disconnected                              | owner disconnect / account deletion             | erased; access withdrawn at Google |
| `calendar_suggestions`                         | title, times, place and link of each Google event not decided on                       | until added or dismissed; 7 days after it ends  | owner / Firestore TTL `expires_ttl`             | erased                             |
| `calendar_sync_jobs`                           | ids of rounds still to be sent to Google                                               | until sent                                      | the sync worker                                 | erased                             |
| `pending_merges`                               | two resumes, briefly                                                                   | 24 h                                            | Firestore TTL `expires_ttl`                     | erased                             |
| `storage:exports/`                             | rendered PDFs                                                                          | 30 days; deleted with their document            | bucket lifecycle + cascade                      | erased                             |
| `storage:resumes/`                             | uploaded files                                                                         | **not retained**                                | not written; 1-day lifecycle sweeps old objects | erased                             |
| `process_failures`                             | ids and codes                                                                          | 30 days                                         | Firestore TTL `expires_ttl`                     | erased                             |
| `rate_limits`                                  | counts                                                                                 | up to 48 h (a daily count), 2 h (an hourly one) | Firestore TTL `expires_at`                      | erased                             |
| `usage`                                        | counts, credit balance                                                                 | account lifetime                                | account deletion                                | erased                             |
| `users`                                        | email, names, language                                                                 | account lifetime                                | account deletion                                | erased                             |
| Firebase Auth                                  | the sign-in identity                                                                   | account lifetime                                | account deletion (last step)                    | erased                             |
| `subscriptions`, `purchases`, `payment_events` | plan, amounts, provider refs                                                           | account lifetime **+ 10 years**                 | TTL `expires_ttl`, stamped at deletion          | legal hold                         |
| `account_deletions`                            | uid, timestamps, counts                                                                | 3 years after completion                        | TTL `expires_ttl`                               | receipt                            |

Processor-side stores:

| Where                            | Holds                                                             | Retention                                                              |
| -------------------------------- | ----------------------------------------------------------------- | ---------------------------------------------------------------------- |
| Firestore point-in-time recovery | everything above                                                  | 7 days                                                                 |
| Cloud Logging                    | request logs with ids and counts, no content                      | 30 days (the `_Default` bucket)                                        |
| Sentry                           | error and performance events, with the uid as the only identifier | up to 90 days                                                          |
| Anthropic                        | request and response for each model call                          | up to 30 days; none under zero-data-retention; never used for training |

**Google Calendar (`google-calendar-sync`, #177).** Connecting is optional and uses one scope,
`calendar.events.owned`. Guests and descriptions are read past and never stored. An event the owner
adds becomes a round (`interview_rounds`) and follows that store's retention. Calendar data is never
sent to the model provider, never used for advertising or training, and never appears in a log, a
trace or a failure record. The use is bound by the Google API Services User Data Policy, including
Limited Use, and the privacy policy says so in both languages.

**Why 10 years for financial records.** Tax and bookkeeping retention runs from 5 to 10 years
across the jurisdictions a global business can be subject to. Germany, France and Italy require 10. The records hold no name, contact or instrument, and after deletion nothing in our systems
links the uid to a person. **[OWNER]** Confirm the period for the operating entity's
jurisdiction, then change `FINANCIAL_RECORD_RETENTION_YEARS` in one place.

**Inactive accounts.** No expiry today: data is kept until the owner deletes it, and the policy
says so. `inactive-account-expiry` (#97) adds deletion after 24 months of inactivity, with a
notice sent first. It needs transactional email, which does not exist yet.

## 5. Processors and international transfers

| Processor               | Receives                                                                                 | Location           | Transfer safeguard                    | DPA                                                                                                                 |
| ----------------------- | ---------------------------------------------------------------------------------------- | ------------------ | ------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| Google Cloud / Firebase | everything stored; reCAPTCHA (App Check): browser and interaction signals                | US (`us-central1`) | SCCs; EU–US Data Privacy Framework    | Cloud Data Processing Addendum. **[OWNER]** accept it in the console.                                               |
| Anthropic               | resume text, posting, answers, career record, per request                                | US                 | SCCs                                  | Anthropic's DPA under its Commercial Terms. **[OWNER]** Confirm it is in force and request **zero-data-retention**. |
| Sentry                  | step names, timings, error types, uid                                                    | US                 | SCCs; DPF                             | Sentry DPA. **[OWNER]** accept it.                                                                                  |
| Umami                   | page addresses, referrer, browser, device, country, three step names; no cookies, no uid | US                 | its own terms; no personal data kept  | Umami Cloud terms. **[OWNER]** accept them.                                                                         |
| PayPal                  | uid (as `custom_id`), item, amount                                                       | global             | its own, as an independent controller | not needed (independent controller)                                                                                 |

A new processor, or a new kind of data sent to an existing one, is added to `PROCESSORS` in
`libs/core/src/lib/retention.ts`. The marketing test then fails until the privacy policy names
it. Tell users before a new processor starts receiving their data.

**Processor retention claims** (Anthropic 30 days, Sentry 90 days) come from the vendors' terms
as of this writing. **[OWNER]** Re-check them against the signed agreements, and again whenever
a plan or contract changes.

## 6. Rights, and how they are honoured

Every user, in every country, has all of these.

| Right                                | How                                                                                   | Time                                 |
| ------------------------------------ | ------------------------------------------------------------------------------------- | ------------------------------------ |
| Access and portability (Art. 15, 20) | Settings → Download your data (`GET /me/export`): a versioned JSON of everything held | immediate                            |
| Rectification (Art. 16)              | Edit the profile, documents and career record in the app                              | immediate                            |
| Erasure of part (Art. 17)            | Delete a document, a letter or the career record                                      | immediate                            |
| Erasure of all (Art. 17)             | Settings → Delete account (`DELETE /me`)                                              | immediate, finished within about 2 h |
| Restriction, objection (Art. 18, 21) | Email `privacy@`                                                                      | **15 days**                          |
| Complaint                            | Any supervisory authority. The policy says so.                                        | —                                    |

**Handling an email request.**

1. Answer only a request sent from the account's own email address, or after the person signs
   in and confirms it in the app. Never act on a request that cannot be tied to the account.
2. Log the request, the date and the answer in the privacy mailbox. Keep the log for 3 years.
   It holds no content.
3. If they ask for a copy or a deletion, point them to the in-app control. If they cannot use
   it, an operator can run the same deletion (`makeAccountDeletion(...).request(uid)`) from a
   trusted shell. The ledger records it the same way.
4. Answer within 15 days. If the request is complex, tell them within 15 days when the answer
   will come. The legal maximum is one month (GDPR), extendable by two.

## 7. Account deletion, and how to verify it

The design is in `openspec/changes/pii-retention-deletion/design.md` §D3. In short:

1. `DELETE /me` requires a sign-in no older than 5 minutes.
2. It then:
   - suspends the identity (revokes tokens and disables sign-in);
   - cancels a live subscription at PayPal;
   - erases every `erase` store;
   - stamps the 10-year hold on the financial records;
   - deletes the identity.
3. `accountDeletionSweep` (hourly) retries any failed step with backoff. Once 65 minutes have
   passed, it makes a **final pass** that removes anything a still-valid token wrote, and then
   marks the ledger `completed`.

**Checking a deletion:** `account_deletions/{uid}` shows its `status`, the per-store `erased`
counts, `failed_step` and `attempts`. A deletion stuck in `pending` or `final_pass` has an open
`account.delete` failure in Sentry, tagged with the step. Nothing needs to be done by hand
unless the failure is a configuration fault, such as payments being unconfigured while a live
subscription exists.

## 8. Security measures

- Everything is encrypted in transit (TLS) and at rest (Google-managed keys). Customer-managed
  keys were considered and not adopted, because they add operational risk without changing who
  can read the data.
- Access control:
  - Firestore and Storage rules deny all client access, so every read and write is owner-scoped
    in the API;
  - identity is taken only from a verified Firebase ID token in any deployed runtime.
- Least privilege: the API's service account, and the render service reachable only by it.
- Observability carries no content (`sentry-observability`, #24). No payloads, bounded scalar
  attributes, the uid as the only identifier, and no session replay.
- The access Google grants to a calendar is encrypted in the application (AES-256-GCM, bound to the
  account) with a key held in Secret Manager, so the database alone opens no calendar. Replacing
  the key: "Google Calendar" in `apps/api/README.md`.
- Failure records never hold messages or inputs (`process-failure-audit`, #96).
- Abuse controls: per-account rate limits, body-size bounds and an instance ceiling
  (`api-protection`, #94).
- **[OWNER]** Enable Cloud Audit Logs _Data Access_ logging for Firestore and Cloud Storage,
  so staff access to user data is itself recorded. Keep human access to production data to
  named individuals.

## 9. Breach response

1. **Contain.** Revoke the credential, disable the path, and preserve the logs.
2. **Assess within 24 hours.**
   - What data was affected, whose, and how many people?
   - Could it identify people or harm them? Resume content and answers count as high risk.
3. **Notify.**
   - **Authority:** the lead supervisory authority within **72 hours** of becoming aware,
     unless the breach is unlikely to result in a risk to people. Where local law is stricter
     (for example, notifying as soon as possible under LGPD), follow it.
   - **People:** affected users without undue delay when the risk is high, in plain language:
     what happened, what data, what we did, and what they can do.
4. **Record.** Record every breach, notified or not: facts, effects, remedial action.
   Accountability requires the record even when no notice is owed.

## 10. Operator checklist before launch

- [ ] Apply the bucket lifecycle and Firestore point-in-time recovery:
      `tools/apply-data-retention.sh <project> <bucket>`.
- [ ] Deploy the TTL policies: `firebase deploy --project prod --only firestore:indexes`. Then check that
      Firestore → TTL lists `calendar_suggestions`, `pending_merges`, `process_failures`, `rate_limits`,
      `subscriptions`, `purchases`, `payment_events` and `account_deletions`.
- [ ] Deploy `accountDeletionSweep` with the API. Cloud Scheduler must be enabled.
- [ ] Accept the Google Cloud, Anthropic and Sentry DPAs. Request Anthropic zero-data-retention.
- [ ] Set Sentry's data retention to the plan's minimum, and keep "Store IP addresses" and
      "Send default PII" off.
- [ ] Create and monitor `privacy@resumegraph.io` and `legal@resumegraph.io`.
- [ ] Name the controller entity and its address in the privacy policy.
- [ ] Decide on an **EU representative** (Art. 27) and a **UK representative**. Both are required
      when an entity with no establishment there offers services to people there. Name them in
      the policy.
- [ ] UK ICO data-protection fee, if the entity is UK-based or UK-registered.
- [ ] Complete a DPIA (§3).
- [ ] Have counsel review this document, the privacy policy and the terms.

## 11. Changing any of this

- **A new collection, storage prefix or processor** first gets an entry in `DATA_INVENTORY` or
  `PROCESSORS`. The API test `retention.spec.ts` fails for an undeclared collection or prefix.
  The type system refuses an account deletion without an eraser for an erasable store. The
  marketing test fails until the policy names a new processor.
- **A new TTL** gets its `ttl_field` in the inventory and a field override in
  `firestore.indexes.json`. The TTL field must be a Firestore **Timestamp**, not an ISO string.
  The test compares the two sets.
- **A change to a retention period** is an OpenSpec change. It updates the inventory, this
  document and both language versions of the privacy policy together.

## 12. Open decisions [OWNER]

1. The controller entity, its address and its governing jurisdiction.
2. The financial-record retention period for that jurisdiction (10 years is assumed).
3. EU and UK representatives.
4. Legal review of this document and the public pages.
5. Confirmation of each processor's DPA and retention terms, and Anthropic zero-data-retention.
