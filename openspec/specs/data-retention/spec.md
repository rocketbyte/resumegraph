# data-retention Specification

## Purpose

TBD - created by archiving change pii-retention-deletion. Update Purpose after archive.

## Requirements

### Requirement: Every store of account data is declared in one inventory

`libs/core` SHALL export a data inventory with one entry per store that holds data about an
account: each Firestore collection, each Cloud Storage prefix, and the identity record. Each
entry SHALL state what the store holds, its category, its legal basis, its retention rule,
and what account deletion does to it. The third-party processors that receive personal data
SHALL be listed beside it, with what each receives and how long it keeps it.

#### Scenario: A collection written by an adapter is in the inventory

- **WHEN** the API test suite enumerates the Firestore collections its adapters write
- **THEN** every one of them appears in the inventory

#### Scenario: An erasable store without an eraser does not compile

- **WHEN** an inventory entry is marked to be erased on account deletion
- **THEN** the account-deletion use case cannot be constructed without an eraser for it

### Requirement: Retention is enforced by the platform

Every store with a time-bounded retention SHALL be deleted by the platform, through a
Firestore TTL policy or a Cloud Storage lifecycle rule declared in the repository, and not
only hidden from reads. A Firestore TTL field SHALL be a Timestamp. The declared TTL policies
SHALL match the inventory.

#### Scenario: A merge proposal is deleted, not only hidden

- **WHEN** a pending merge is written
- **THEN** it carries a Timestamp `expires_ttl` 24 hours ahead, and the deployment declares a
  TTL policy on that field
- **AND** a read after `expires_at` still returns nothing

#### Scenario: The declared TTL policies match the inventory

- **WHEN** `firestore.indexes.json` is compared with the inventory's TTL entries
- **THEN** each TTL entry has exactly one TTL field override, on the field the adapter writes

#### Scenario: Rendered artifacts expire

- **WHEN** the committed bucket lifecycle is read
- **THEN** it deletes objects under `exports/` 30 days after creation, and objects under
  `resumes/` 1 day after creation

### Requirement: Uploaded originals are not retained

A route that accepts an uploaded resume SHALL extract its text in memory and SHALL NOT write
the uploaded bytes to storage. A failed extraction SHALL still be reported and audited, under
an identifier that names the attempt.

#### Scenario: An upload stores nothing

- **WHEN** a PDF is posted to `/intake/resume` or `/career-profile/sources`
- **THEN** no object is written to the file store

#### Scenario: A failed extraction is still audited

- **WHEN** extraction of an upload fails
- **THEN** the failure is reported with a subject of the form `upload:<id>` and the response
  carries the report's reference

### Requirement: Deleting a document deletes what was rendered from it

Rendered artifacts SHALL be stored under their subject (`exports/{owner}/{subject}/…`).
Deleting a run SHALL delete the artifacts rendered from it and from each of its cover
letters. Deleting a cover letter SHALL delete the artifacts rendered from it.

#### Scenario: A run's PDFs go with it

- **WHEN** the owner exports a run as PDF and then deletes the run
- **THEN** no object remains under `exports/{owner}/{run_id}/`

#### Scenario: A letter's PDFs go with it

- **WHEN** the owner deletes a cover letter that was exported
- **THEN** no object remains under `exports/{owner}/{letter_id}/`

### Requirement: Financial records kept after deletion are minimal and time-bounded

Financial records kept after an account is deleted SHALL be only those a legal obligation
requires (subscriptions, purchases, payment events), and SHALL hold no name, contact detail,
payment instrument or content. They SHALL
be keyed only by the deleted account's uid, and SHALL carry a TTL that deletes them 10 years
after the account was deleted.

#### Scenario: The legal hold is stamped at deletion

- **WHEN** an account with a purchase is deleted
- **THEN** the purchase remains with an `expires_ttl` ten years after the deletion
- **AND** no record keyed to that uid holds an email, a name, or resume content
