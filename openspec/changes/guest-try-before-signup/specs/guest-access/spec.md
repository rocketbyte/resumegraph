## ADDED Requirements

### Requirement: A visitor can start from the landing page without an account

The app SHALL offer two guest entries that need no account: `/try` (optionally with `template`)
SHALL start a blank resume and open it in the editor, and `/try/tailor` SHALL open the tailoring
flow. A signed-out visitor at either entry SHALL be shown the launch screen at once, while a guest
session — a Firebase anonymous account — starts and the visitor is taken where they asked to go,
with nothing asked of them. An account following either entry SHALL land on the app's own
equivalent (tailoring, or "start a new resume").

#### Scenario: Create my resume opens the editor on a blank resume

- **WHEN** a signed-out visitor opens `/try?template=modern`
- **THEN** the launch screen shows, a guest session starts, and the editor opens on a new blank
  resume in the Modern template

#### Scenario: Tailor my resume opens the tailoring flow

- **WHEN** a signed-out visitor opens `/try/tailor`
- **THEN** the launch screen shows, a guest session starts, and the tailoring flow opens

#### Scenario: Other signed-out addresses still require sign-in

- **WHEN** a signed-out visitor opens any address other than a guest entry
- **THEN** the sign-in surface is shown and no guest session is created

### Requirement: A guest uses the app's own screens, standalone

A guest SHALL be shown the app's own tailoring, preview and editor screens at the app's own
addresses, outside the app's shell, in a guest layout that adds only a header in the wizard's
style (the product's mark; tailor, new resume, save; `guest-pages-wizard-style`, #158) and the
account prompt. The header SHALL sit above the screen and SHALL NOT cover it. A guest SHALL NEVER be shown the app's shell: a guest who opens
any address other than a guest page (an entry, tailoring, or a document's preview, editor or
interview) SHALL be shown sign-in, and a link inside the guest pages to any other address SHALL
reopen their newest resume. A guest SHALL NOT be shown usage counts or quotas, and SHALL be offered
an account where a signed-in user would be offered the career profile.

#### Scenario: The editor's links work unchanged

- **WHEN** a guest presses Preview in the editor
- **THEN** the preview of the same resume opens, in the guest layout

#### Scenario: A guest opening the app's address is shown sign-in

- **WHEN** a guest opens `/resumes` or the app's root
- **THEN** the sign-in surface is shown, not the app's shell and not the guest pages

#### Scenario: A guest is never shown a count

- **WHEN** a guest uses any guest screen
- **THEN** no allowance count, quota or plan meter is shown

#### Scenario: A guest's preview offers an account, not a limit

- **WHEN** a guest opens the preview of a tailored resume
- **THEN** the side column offers to create a free account to keep it
- **AND** no career-profile limit is shown

### Requirement: The server allows a guest only an explicit list of operations

The API SHALL identify a guest by the verified token's sign-in provider being `anonymous`. A guest
SHALL be served only for the method and route-pattern pairs on the guest allowlist: reading the
profile, usage and their own documents; creating a blank resume; reading an uploaded resume and a
job posting; creating, interviewing and retrying a tailored resume; and saving a document's
presentation, name and archive state. Every other request from a guest — including deleting,
exporting, translating, cover letters, the career profile and billing — SHALL be refused with `403`
and `{ error: 'account_required' }` before any work is done. Matching SHALL use the matched route
pattern, never the raw path or query, and the refusal SHALL be an expected outcome, not a reported
failure.

#### Scenario: A guest cannot delete a document

- **WHEN** a guest calls `DELETE /runs/:id` for their own document
- **THEN** the API responds `403 account_required` and deletes nothing

#### Scenario: A guest cannot download

- **WHEN** a guest calls `POST /runs/:id/export` for their own document
- **THEN** the API responds `403 account_required` and renders nothing

#### Scenario: A route added later is closed to guests by default

- **WHEN** a new route is registered and not added to the allowlist
- **THEN** a guest calling it receives `403 account_required`

### Requirement: Guests must present App Check

A guest request without a valid App Check token SHALL be refused whenever App Check is in `monitor`
or `enforce` mode, regardless of the mode applied to accounts. When App Check is `off`, guest
requests SHALL be handled as any other.

#### Scenario: Monitor mode enforces for guests

- **WHEN** App Check is `monitor` and a guest request carries no valid App Check token
- **THEN** the request is refused, while the same request from an account is served and logged

### Requirement: A resume with no name on file starts with a placeholder

`POST /runs/blank`, and `POST /runs/import` when the file yields no name, SHALL use the name on file
— the career profile's, then the account's — and, when there is none, SHALL start the resume with a
placeholder name ("Your Name", or "Tu Nombre" for a Spanish account) instead of refusing.

#### Scenario: A guest's blank resume starts with the placeholder

- **WHEN** a guest with nothing on file calls `POST /runs/blank`
- **THEN** the resume is created and carries the name "Your Name"

#### Scenario: An account's name on file still wins

- **WHEN** an account with a career-profile name calls `POST /runs/blank`
- **THEN** the created resume carries the career-profile name

### Requirement: What a guest may make is bounded

A guest account SHALL make at most one tailored resume in its lifetime, reserved in the same
transaction as the allowance and released if analysis fails, and at most three blank resumes. Guest
uploads and tailoring SHALL additionally be limited per client network address, keyed by a keyed
hash so the address is never stored, and guest tailoring by a global daily budget. A guest beyond any
limit SHALL be refused before any model call with `429 { error: 'guest_limit' }`. `GET /usage` SHALL
tell a guest, as yes-or-no flags and never as counts, whether they may still tailor and start a blank
resume.

#### Scenario: A second tailored resume is refused

- **WHEN** a guest who has made one tailored resume asks for another
- **THEN** the API refuses before any model call

#### Scenario: A fourth blank resume is refused

- **WHEN** a guest who has started three blank resumes starts another
- **THEN** the API refuses with `guest_limit`

#### Scenario: The usage view says yes or no

- **WHEN** a guest who has tailored once reads `GET /usage`
- **THEN** it carries `guest: { tailor: false, blank: true }` and the app shows no count

#### Scenario: The daily budget caps all guests

- **WHEN** the global daily guest budget is exhausted
- **THEN** further guest tailoring is refused before any model call, and accounts are unaffected

### Requirement: Reaching a guest limit is told kindly

The app SHALL tell a guest kindly, without counts, when they reach something that needs an account —
another tailored or blank resume, a download, a translation — and SHALL offer to create a free
account so they can keep creating resumes and keep their documents in one place. The offer SHALL
come from one account prompt the guest layout provides; screens SHALL NOT know what a guest is.

#### Scenario: A blocked download offers an account

- **WHEN** a guest opens the download menu
- **THEN** it says an account is needed to download and offers to create one

#### Scenario: The blank limit offers an account or the guest's resumes

- **WHEN** a guest at the blank limit presses New resume
- **THEN** a friendly message offers "Create free account" or "Open my resumes"

### Requirement: Signing up keeps the guest where they are

Sign-up SHALL link the new credential to the guest's existing account, so their documents, edits and
address are unchanged, and the app SHALL then render the full app at the same address. When the email
or Google account already has an account, the guest SHALL sign in to it and their documents SHALL be
claimed into it by `POST /guest/claim`, which verifies the guest's token with revocation checking,
requires it to be anonymous, under an hour old and a different uid from a non-anonymous caller,
moves at most 20 documents and never counters or credits, and then deletes the guest. A replayed
claim SHALL succeed without effect.

#### Scenario: Saving from the editor keeps the editor open

- **WHEN** a guest editing a resume creates an account from "Save my resume"
- **THEN** the full app appears around the same editor, at the same address

#### Scenario: A returning user keeps the work they started as a guest

- **WHEN** a guest signs up with an email that already has an account and signs in to it
- **THEN** the guest's documents appear in that account and the guest account is deleted

#### Scenario: Allowance does not move

- **WHEN** a claim moves a guest's documents
- **THEN** the caller's usage counters and credits are unchanged

### Requirement: Guest data is deleted after 7 days

The API SHALL record a guest session (`guest_sessions/{uid}`, uid and timestamps only) on a guest's
first request, expiring 7 days after it starts. A scheduled sweep SHALL find expired sessions and, for
each, confirm with the identity provider whether the account is still anonymous: if so, delete the
account and everything it owns through the account-deletion process; if it has been linked since,
remove only the session record. The `guest_sessions` store SHALL be declared in `DATA_INVENTORY`.

#### Scenario: An unclaimed guest is erased

- **WHEN** a guest session is past its expiry and the account is still anonymous
- **THEN** the account and all of its documents and uploads are deleted

#### Scenario: A guest who signed up is kept

- **WHEN** a guest session is past its expiry but the account has been linked to a credential
- **THEN** no data is deleted and the session record is removed

#### Scenario: Failures are recorded without content

- **WHEN** a guest expiry or claim fails
- **THEN** the failure is reported with process `guest.expire` or `guest.claim` and holds only ids,
  codes and counts
