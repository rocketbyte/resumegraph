## ADDED Requirements

### Requirement: The candidate can reach their career record from primary navigation

The application SHALL offer a **Global resume** section in primary navigation, addressable by its
own URL, showing the signed-in candidate's career record.

It SHALL be presented **before** the list of tailored documents, so that navigation reads in the
direction the data flows: the record is what documents are made from.

The section SHALL show the record only for the signed-in account, and SHALL offer no way to address
another account's.

#### Scenario: The section is reachable

- **WHEN** a signed-in candidate opens the application
- **THEN** primary navigation offers Global resume, above the tailored-documents section, and
  choosing it opens the record at its own address

#### Scenario: Only the candidate's own record

- **WHEN** the Global resume screen loads
- **THEN** it shows the signed-in account's record, and the screen offers no control that addresses
  another account's

### Requirement: A candidate with no record is offered a way to start one, with no model call

When the candidate has no career record, the screen SHALL explain what the record is and what it
will be used for, and SHALL offer to **start one from scratch**.

Starting from scratch SHALL collect only what cannot be stood in for — the candidate's name and the
contact details they choose to show — and SHALL then present the record in the editor with its
sections carrying **placeholder guidance**: text describing what belongs in each section, which is
never stored as content, never exported, and never mistakable for the candidate's own writing.

Starting from scratch SHALL make **no model call** and SHALL consume no usage allowance.

The screen SHALL NOT offer a control for a way of creating a record that the product does not yet
support.

#### Scenario: The empty state explains and offers a start

- **WHEN** a candidate with no record opens Global resume
- **THEN** the screen explains what the record is and offers to start one from scratch

#### Scenario: From scratch asks only what cannot be inferred

- **WHEN** the candidate starts from scratch
- **THEN** they are asked for their name and the contact details they want shown, and nothing else

#### Scenario: The new record shows what belongs where

- **WHEN** a from-scratch record opens in the editor
- **THEN** each section shows guidance describing what belongs in it, and that guidance is not
  stored as the record's content

#### Scenario: Starting from scratch is free

- **WHEN** a candidate starts a record from scratch
- **THEN** no model is called and no usage allowance is consumed

#### Scenario: Unbuilt paths are absent, not disabled

- **WHEN** the empty state is inspected before the build-from-a-document path exists
- **THEN** no control for it is shown

### Requirement: The record is readable and editable in place

When the candidate has a career record, the screen SHALL render it as a document and SHALL let the
candidate edit its text directly, using the same editing surface tailored resumes use.

An edit SHALL change the **record itself**. The screen SHALL NOT store the candidate's career record
as a difference against some other document.

The screen SHALL report a failure to load and a failure to save in place, saying what happened and
offering to try again, rather than showing an empty or stale document.

A save that conflicts with a newer version of the record SHALL be reported to the candidate and
SHALL NOT overwrite the newer record.

#### Scenario: The record is edited directly

- **WHEN** the candidate edits a line of their career record
- **THEN** the record's own content changes, and no separate overlay is written

#### Scenario: Loading fails visibly

- **WHEN** the record cannot be loaded
- **THEN** the screen says so and offers to retry, and does not present an empty document as the
  candidate's record

#### Scenario: A conflicting save is not silently applied

- **WHEN** a save is refused because the record has moved on
- **THEN** the candidate is told, and the stored record is unchanged

### Requirement: The candidate can see what the record is built from

The screen SHALL show the **sources** the record was built from — what each was and when it was
added — and, for a selected line, SHALL show what supports that line.

The disclosure SHALL be accurate when there is one source and when there are several, including
attributing a line the candidate typed themselves to their own editing rather than to a document.

#### Scenario: The sources are listed

- **WHEN** the candidate opens their record
- **THEN** the screen lists the sources it was built from, each with what it was and when it was
  added

#### Scenario: A line discloses its support

- **WHEN** the candidate selects a line of the record
- **THEN** the screen shows what supports that line

#### Scenario: A typed line is attributed to the candidate

- **WHEN** the candidate types a line themselves and then selects it
- **THEN** it is attributed to their own editing, not to a document

### Requirement: The record can be deleted on its own

The screen SHALL offer **deleting the career record on its own**, without deleting the account. The
action SHALL be confirmed before it takes effect, and the confirmation SHALL name what will be
removed and what will remain.

After deletion the candidate's account, their runs, and their tailored documents SHALL be unaffected,
and the screen SHALL return to the state offered to a candidate with no record.

#### Scenario: Deleting the record is confirmed and scoped

- **WHEN** the candidate chooses to delete their career record
- **THEN** they are asked to confirm, and the confirmation states that the record is removed while
  the account and their documents remain

#### Scenario: Deletion leaves everything else

- **WHEN** the record has been deleted
- **THEN** the account, its runs and its tailored documents are unchanged, and the screen offers to
  start a new record

### Requirement: The career record is not offered as a downloadable document

The screen SHALL NOT offer to export, download, or print the career record.

#### Scenario: No export control exists

- **WHEN** the Global resume screen is inspected
- **THEN** it offers no export, download, or print action for the record

## Notes — amended after implementation

Two requirements were **removed by the product owner's decision**, and the screen no longer carries
the copy that satisfied them:

- _"The screen SHALL state plainly that the career record is kept until the candidate deletes it"_ —
  a personal-data retention disclosure. What the deletion removes and leaves is still named in the
  **confirmation dialog**, which the requirement above still holds; what is gone is the standing
  statement on the screen.
- _"The screen SHALL say why"_ there is no export, and link to tailoring. The absence of an export
  control is still required; the explanation beside it is not.

Recorded here rather than left as a spec describing a screen that no longer says these things. The
retention removal is worth revisiting against the workspace's PII-by-default rule.
