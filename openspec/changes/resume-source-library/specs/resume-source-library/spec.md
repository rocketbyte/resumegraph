## ADDED Requirements

### Requirement: Provided resumes are recorded as reusable sources

The system SHALL record every resume accepted by intake as a source entry belonging to the
authenticated caller, capturing a display name (when the upload supplied a filename), the content
type, the creation time, and a reference to the already-stored original. The entry SHALL NOT store
a copy of the resume text or bytes; the stored original remains the single copy.

#### Scenario: An accepted upload becomes a source entry

- **WHEN** a signed-in candidate's resume is accepted by intake
- **THEN** a source entry is recorded for that candidate referencing the stored original, and the
  intake response carries the entry's identifier

#### Scenario: The entry holds no resume text

- **WHEN** a source entry is recorded
- **THEN** it holds only the display name, content type, creation time, and the reference to the
  stored original — no resume text and no resume bytes

### Requirement: A candidate can list their most recent source resumes

The system SHALL expose the authenticated caller's source resumes, most recent first, as summaries
containing the display name, content type, creation time, and identifier — and no resume text. The
number returned SHALL be limited to a small, server-enforced maximum regardless of what the client
requests.

#### Scenario: Sources are listed newest first

- **WHEN** a signed-in candidate with several recorded resumes requests their sources
- **THEN** the summaries are returned most recent first

#### Scenario: The returned count is capped server-side

- **WHEN** a client requests more sources than the server maximum
- **THEN** no more than the server maximum are returned

#### Scenario: Listing is summary-only

- **WHEN** source summaries are returned
- **THEN** they contain no resume text and no reference that addresses the stored original directly

### Requirement: Source resumes are owner-scoped

Source entries SHALL be readable and resolvable only by the user who owns them. A request naming
another user's entry SHALL be refused in a way that does not distinguish it from an entry that does
not exist, and an unauthenticated request SHALL be rejected.

#### Scenario: Another user's source is not listed

- **WHEN** a signed-in user lists their sources
- **THEN** only their own entries are returned

#### Scenario: Another user's source cannot be resolved

- **WHEN** a user names a source entry owned by someone else
- **THEN** the request is refused as not found, with no indication that the entry exists

#### Scenario: Unauthenticated access is rejected

- **WHEN** the sources endpoint is called without a valid identity
- **THEN** it responds 401

### Requirement: A new tailoring can start from a recorded source

A candidate SHALL be able to start a tailoring run from one of their recorded source resumes
instead of providing the document again. Resolving a source SHALL yield the same resume text the
original intake produced, SHALL NOT store a second copy of the document, and SHALL NOT record a
duplicate entry.

#### Scenario: Selecting a source yields its resume text

- **WHEN** a candidate starts intake by naming one of their source entries
- **THEN** the resume text of the stored original is returned, ready to create a run

#### Scenario: Reuse creates no duplicate

- **WHEN** the same source entry is used for several runs
- **THEN** the stored original and its source entry remain single — no new copy and no new entry

#### Scenario: A source whose original is gone is refused

- **WHEN** a source entry is named but its stored original no longer exists
- **THEN** the request is refused as not found rather than failing as a server error

### Requirement: Source resume records are personal data

Source entries SHALL be treated as personal data: display names commonly contain the candidate's
name. They SHALL be denied by default to direct client access, SHALL be owner-scoped on every
read, and SHALL be deleted together with the stored originals they reference when the owner's data
is deleted.

#### Scenario: Direct client access is denied

- **WHEN** a client attempts to read the source records outside the owner-scoped API
- **THEN** access is denied

#### Scenario: Deletion removes record and original together

- **WHEN** a user's data is deleted
- **THEN** their source entries are deleted along with the stored originals those entries reference
