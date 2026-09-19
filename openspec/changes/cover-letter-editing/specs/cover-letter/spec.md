## ADDED Requirements

### Requirement: A stored cover letter can be revised by its owner

The owner of a cover letter SHALL be able to revise it in place: the name it is signed with, the
date it is printed with, and its text. Revising SHALL NOT call a model, SHALL NOT consume any
allowance, and SHALL be repeatable without limit.

The revision SHALL be stored, so that the letter shown, the text copied and the file downloaded
are all the revised letter. The request SHALL be owner-scoped, answering identically for a letter
that does not exist and one belonging to another account, and SHALL be refused when what is sent
is not a letter.

A revision SHALL NOT be able to store a letter the page cannot draw: whatever the candidate does
not supply — the recipient, or a part they have emptied — SHALL be kept from the letter being
revised.

#### Scenario: Revising the text

- **WHEN** the owner edits the letter's wording and saves
- **THEN** the letter is stored as written and shown as stored
- **AND** no model call is made and no allowance is consumed

#### Scenario: Downloading after a revision

- **WHEN** a revised letter is downloaded
- **THEN** the file carries the revised text and the date that was set

#### Scenario: Another account's letter

- **WHEN** an account tries to revise a letter it does not own
- **THEN** the answer is "not found" and the letter is unchanged

#### Scenario: An emptied letter

- **WHEN** the owner saves with the body emptied
- **THEN** the letter keeps the text it had rather than being stored with none
