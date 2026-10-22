# resume-library — Delta

## ADDED Requirements

### Requirement: One offer asks which way to start

The Resumes section SHALL present a **single** way into a new document, and activating it SHALL ask
which way the candidate wants: a blank page, or a resume they already have.

The offer SHALL be named for the **question** rather than for either answer, so that activating it
cannot promise one outcome and then ask whether that outcome was intended.

Both answers SHALL be presented together, and choosing the import SHALL accept the file in the same
act — the candidate SHALL NOT have to confirm the choice and then separately begin an upload.

Neither answer SHALL create anything until it is chosen: opening the question SHALL have no effect.

Each answer SHALL state what it costs — that a blank page is free and that an import consumes an
allowance — and SHALL state the accepted file formats, **before** either is chosen.

#### Scenario: One offer leads the section

- **WHEN** the Resumes section is shown to a user who has documents
- **THEN** exactly one way to start a new document is offered, ahead of the documents

#### Scenario: The offer is named for the question

- **WHEN** the offer is shown
- **THEN** it is named for starting a resume rather than for starting a blank one

#### Scenario: Asking creates nothing

- **WHEN** the candidate activates the offer
- **THEN** the question is shown and no document has been created

#### Scenario: Both ways are offered together, with their costs

- **WHEN** the question is shown
- **THEN** both the blank page and the import are offered, each stating what it costs, and the
  accepted formats are stated

#### Scenario: The import takes the file in the same act

- **WHEN** the candidate supplies a file to the import answer
- **THEN** the import begins, without a separate step confirming the choice first

#### Scenario: Dismissing the question creates nothing

- **WHEN** the candidate dismisses the question without answering
- **THEN** no document has been created

#### Scenario: One way at a time

- **WHEN** one way is already under way
- **THEN** the other cannot be started, so a second document is never created unasked

### Requirement: An imported resume opens in the editor, populated

On a successful import the app SHALL open the new document in the editor, with the fields the
resume supplied already filled in, so the candidate's first act is to correct what was read rather
than to type what they already had.

The editor SHALL be the correction surface: the app SHALL NOT require the candidate to approve the
extraction in a separate step before the document exists.

#### Scenario: The import lands in the editor

- **WHEN** an import succeeds
- **THEN** the new document opens in the editor with its extracted fields populated

### Requirement: The import reports what went wrong, in terms the candidate can act on

The question SHALL stay open when an answer fails, so the candidate can try again without
reopening it, and SHALL distinguish, in what it tells them:

- a file whose format is not accepted, naming the formats that are;
- a file too large to accept;
- a file that yielded **too little text to build a resume from** — which is what a scanned or
  image-only document produces, and which SHALL NOT be reported as success nor as a generic
  failure;
- an exhausted allowance, which is not a failure of the file;
- any other failure, which SHALL leave the candidate able to try again.

No failure SHALL leave a document created but empty.

#### Scenario: An unsupported file names the accepted formats

- **WHEN** the candidate chooses a file of a format the import does not accept
- **THEN** the view says so and names the formats it accepts

#### Scenario: A scanned document is reported as unreadable, not as empty

- **WHEN** a chosen file yields too little text to build a resume from
- **THEN** the view says the file could not be read, and no document is created

#### Scenario: An exhausted allowance is reported as such

- **WHEN** the candidate's extraction allowance is spent
- **THEN** the view says so rather than reporting a problem with the file

#### Scenario: A failure leaves nothing behind

- **WHEN** an import fails for any reason
- **THEN** no document has been created
