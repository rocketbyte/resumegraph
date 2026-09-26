# Tasks — pii-retention-deletion

## 1. Inventory and schemas (libs/core)

- [x] 1.1 (libs/core) `retention.ts`: `DATA_INVENTORY`, `PROCESSORS`, `ErasableStore`, and the
      retention constants (`FINANCIAL_RECORD_RETENTION_YEARS`,
      `DELETION_RECEIPT_RETENTION_YEARS`, `RECENT_SIGN_IN_SECONDS`, `FINAL_PASS_DELAY_MINUTES`,
      `EXPORT_RETENTION_DAYS`).
- [x] 1.2 (libs/core) `account-deletion.ts`: the ledger record, the deletion response and the
      export document schemas. `account.delete` joins `FailureProcessSchema`, and
      `ReauthenticationRequiredError` is added.
- [x] 1.3 (libs/core) Ports `IdentityDirectory`, `DeletionLedger` and `FinancialRecordHold`.
- [x] 1.4 (libs/core) Owner-wide erase methods: `removeAllForOwner` on `RunStore`,
      `CoverLetterStore`, `PendingMergeStore` and `FailureLog`, `remove` on `ProfileStore`,
      `forget` on `RateLimiter`, and `deletePrefix` on `ResumeFileStore`. `removeByRun` now
      yields the removed letter ids.
- [x] 1.5 (libs/core) Remove `resume_ref` from `ResumeIntakeResponseSchema`.

## 2. Enforcement (apps/api, repo config)

- [x] 2.1 (apps/api) `pending_merges` writes `expires_ttl` as a Timestamp.
- [x] 2.2 (repo) `firestore.indexes.json` declares TTL on `pending_merges`, `account_deletions`,
      `subscriptions`, `purchases` and `payment_events`.
- [x] 2.3 (repo) Commit `storage.lifecycle.json` and `tools/apply-data-retention.sh` (the
      lifecycle and point-in-time recovery).
- [x] 2.4 (apps/api) The intake and source routes stop storing uploads, and audit failures as
      `upload:<id>`.
- [x] 2.5 (apps/api) Export objects are keyed under their subject, and run and letter deletion
      remove the subject prefixes.

## 3. Adapters (apps/api)

- [x] 3.1 (apps/api) Firestore, Storage and in-memory implementations of every new port method
      (`adapters/firestore-erase.ts` pages the deletes).
- [x] 3.2 (apps/api) `firebase-identity-directory.ts`, and `CallerIdentity` carries
      `auth_time`.
- [x] 3.3 (apps/api) `firestore-deletion-ledger.ts` and `firestore-financial-hold.ts`.

## 4. Deletion and export (apps/api)

- [x] 4.1 (apps/api) `account/deletion.ts`: the first pass, the final pass and the sweep, driven
      by the `Erasers` table built in the composition root.
- [x] 4.2 (apps/api) `routes/account.ts`: `DELETE /me` and `GET /me/export`, plus the
      `data_export` rate limit, the `onError` branch and the expected outcome for
      re-authentication.
- [x] 4.3 (apps/api) `accountDeletionSweep`, a scheduled function (hourly).
- [x] 4.4 (apps/api) Tests for inventory coverage and the TTL declarations
      (`retention.spec.ts`).
- [x] 4.5 (apps/api) Tests for the deletion passes, the provider failure then the sweep, and the
      final pass (`account/deletion.spec.ts`).
- [x] 4.6 (apps/api) Tests for recent sign-in, full erasure, export content, export isolation,
      the rate limit, and the cascades (`routes/account.spec.ts`), and for uploads storing
      nothing (`routes/intake.spec.ts`).

## 5. App (apps/web)

- [x] 5.1 (apps/web) `AccountClient` gains `deleteAccount` and `exportData`. `auth.ts` gains
      `reauthenticate` and `currentSignInMethod`.
- [x] 5.2 (apps/web) The Preferences danger zone offers "Download your data", and
      `DeleteAccountDialog` covers the typed email, re-authentication, the result and
      sign-out. Messages in EN and ES.
- [x] 5.3 (apps/web) Tests for the dialog's gating and flow (`DeleteAccountDialog.spec.tsx`).

## 6. Policy (docs, apps/marketing)

- [x] 6.1 (docs) `docs/data-protection.md`: the internal policy, the record of processing, the
      breach response and the operator checklist.
- [x] 6.2 (apps/marketing) Rewrite the privacy policy and update the terms, in EN and ES.
- [x] 6.3 (apps/marketing) Tests: every processor is named, and the retention periods and
      deletion terms are stated.
- [x] 6.4 (apps/api) README: retry table row, the retention section, the data-export limit, and
      the deployment step.

## 7. Roadmap and verification

- [x] 7.1 (openspec) ROADMAP: the #28 row and notes, `inactive-account-expiry` (#97) ⬜, and the
      ownership table.
- [x] 7.2 `pnpm nx run-many -t test,typecheck,lint -p core agents api web marketing`,
      `pnpm exec tsc -b apps/web/tsconfig.spec.json`, and `pnpm nx format:check`.
- [ ] 7.3 (operator) Every item in `docs/data-protection.md` §10.
