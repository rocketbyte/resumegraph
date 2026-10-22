# account-deletion Specification

## Purpose

TBD - created by archiving change pii-retention-deletion. Update Purpose after archive.

## Requirements

### Requirement: The owner can delete their account

The API SHALL expose `DELETE /me`. A successful request SHALL erase every store the data
inventory marks for erasure, place the financial records on their legal hold, cancel a live
subscription at the provider, and delete the sign-in identity. Deletion SHALL be final: there
is no grace period and no restore.

#### Scenario: Everything is erased

- **WHEN** an account with runs, cover letters, a career record, a profile, usage and exported
  PDFs calls `DELETE /me` with a recent sign-in
- **THEN** the response is `200 { status: "erased" }`
- **AND** none of those records or objects remain, and the identity no longer exists

#### Scenario: A live subscription is cancelled first

- **WHEN** the account has an active subscription at the payment provider
- **THEN** the subscription is cancelled at the provider before any data is erased

#### Scenario: Deleting twice is harmless

- **WHEN** `DELETE /me` is called again for an account already being deleted
- **THEN** it continues the same deletion rather than failing or starting another

### Requirement: Deletion requires a recent sign-in

`DELETE /me` SHALL refuse a request whose token records a sign-in older than 5 minutes, with
`403 { error: "reauthentication_required" }`, and SHALL erase nothing. The app SHALL
re-authenticate the person and retry.

#### Scenario: A stale session cannot delete

- **WHEN** `DELETE /me` is called with a token whose sign-in time is 10 minutes old
- **THEN** the response is 403 `reauthentication_required` and no data is touched

### Requirement: A deletion that fails is finished by the server

The progress of a deletion SHALL be recorded in a ledger holding only the uid, the status,
timestamps, attempt counts and per-store counts. When a step fails, the failure SHALL be
reported with process `account.delete` and retry `server`, the request SHALL answer
`202 { status: "scheduled", reference }`, and a scheduled job SHALL retry the deletion with
backoff until it completes. The identity SHALL be suspended before any erasure, so the
account cannot be used while a deletion is pending.

#### Scenario: A provider outage does not abandon the deletion

- **WHEN** the payment provider is unavailable during `DELETE /me`
- **THEN** the response is 202 `scheduled` with a reference, the identity is disabled, and no
  data has been erased yet
- **AND** a later sweep with the provider available completes the deletion

### Requirement: A final pass removes anything written after deletion

After the identity is deleted, the scheduled job SHALL erase the account's stores once more,
no earlier than 65 minutes later (the longest ID-token lifetime plus a margin). Only after
that pass SHALL the deletion be marked completed. The ledger record SHALL then expire 3 years
after completion.

#### Scenario: A stale tab recreates a profile

- **WHEN** a request carrying an unexpired token recreates `users/{uid}` after the first pass
- **THEN** the final pass deletes it, and the ledger reads `completed` only afterwards

### Requirement: The app offers deletion honestly

The Preferences danger zone SHALL offer account deletion in a dialog that:

- states what is erased and what is kept, and why;
- states that credits and the rest of a paid period are forfeited;
- offers the data export first;
- requires the person to type their account's email address.

On confirmation the app SHALL re-authenticate the person when the server asks, call
`DELETE /me`, and sign them out on either `erased` or `scheduled`.

#### Scenario: The confirmation is not a single click

- **WHEN** the dialog is open and the typed text is not the account's email address
- **THEN** the delete button is disabled
