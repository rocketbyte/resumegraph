# resume-library — Delta

## ADDED Requirements

### Requirement: The section offers starting from a résumé the candidate already has

The Resumes section SHALL offer, beside the blank page and with equal standing, starting a document
from a résumé the candidate already has.

The two SHALL be presented as **two choices**, each saying what it gives. Pressing one SHALL NOT
open a question asking which of the two was meant: the choice is made by the press, and a control
labelled "blank" must not then ask whether blank was intended.

The offer SHALL state which file formats it accepts, and SHALL state that it consumes an allowance,
**before** a file is chosen — never after, and never only on the bill.

#### Scenario: Both ways to start are offered

- **WHEN** the Resumes section is shown to a user who has documents
- **THEN** starting from a blank page and starting from an existing résumé are both offered

#### Scenario: Choosing is not asked twice

- **WHEN** the candidate activates either offer
- **THEN** the flow for that offer begins, without first asking which of the two was intended

#### Scenario: The cost and the formats are stated up front

- **WHEN** the import offer is shown
- **THEN** the accepted formats and the allowance it consumes are stated before a file is chosen

### Requirement: An imported résumé opens in the editor, populated

On a successful import the app SHALL open the new document in the editor, with the fields the
résumé supplied already filled in, so the candidate's first act is to correct what was read rather
than to type what they already had.

The editor SHALL be the correction surface: the app SHALL NOT require the candidate to approve the
extraction in a separate step before the document exists.

#### Scenario: The import lands in the editor

- **WHEN** an import succeeds
- **THEN** the new document opens in the editor with its extracted fields populated

### Requirement: The import reports what went wrong, in terms the candidate can act on

The import SHALL distinguish, in what it tells the candidate:

- a file whose format is not accepted, naming the formats that are;
- a file too large to accept;
- a file that yielded **too little text to build a résumé from** — which is what a scanned or
  image-only document produces, and which SHALL NOT be reported as success nor as a generic
  failure;
- an exhausted allowance, which is not a failure of the file;
- any other failure, which SHALL leave the candidate able to try again.

No failure SHALL leave a document created but empty.

#### Scenario: An unsupported file names the accepted formats

- **WHEN** the candidate chooses a file of a format the import does not accept
- **THEN** the view says so and names the formats it accepts

#### Scenario: A scanned document is reported as unreadable, not as empty

- **WHEN** a chosen file yields too little text to build a résumé from
- **THEN** the view says the file could not be read, and no document is created

#### Scenario: An exhausted allowance is reported as such

- **WHEN** the candidate's extraction allowance is spent
- **THEN** the view says so rather than reporting a problem with the file

#### Scenario: A failure leaves nothing behind

- **WHEN** an import fails for any reason
- **THEN** no document has been created
