## ADDED Requirements

### Requirement: Cover letters can be archived, restored and deleted

A cover letter's menu SHALL offer to archive it, which hides it from the default list and changes
nothing else, and an archived letter's menu SHALL offer to restore it. The menu SHALL offer to
delete a letter after a confirmation, which removes the letter and nothing else. Both SHALL be
owner-scoped. A letter that is missing or belongs to another account SHALL receive the same
not-found answer.

#### Scenario: Archiving hides a letter

- **WHEN** the owner archives a cover letter
- **THEN** it leaves the default list and appears in the Archived view

#### Scenario: Deleting removes only the letter

- **WHEN** the owner confirms deleting a cover letter
- **THEN** the letter is gone, and the résumé it was written from is unchanged

#### Scenario: Another account's letter cannot be changed

- **WHEN** a caller archives or deletes a letter they do not own
- **THEN** the request is refused as not found

### Requirement: The cover-letter list is laid out like the documents library

The cover-letter list SHALL offer the grid and list views with a remembered choice (a list above
eight letters when nothing is remembered), SHALL group letters under Today, This week, This month
and Earlier, and SHALL offer an Archived view from a more-views control, held in the address.

#### Scenario: Letters are grouped by date

- **WHEN** the owner has a letter from today and one from months ago
- **THEN** they appear under Today and Earlier

#### Scenario: The list view is remembered

- **WHEN** the owner switches the cover letters to the list view and returns later
- **THEN** they are shown as a list
