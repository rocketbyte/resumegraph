## ADDED Requirements

### Requirement: A document can be archived and restored

A document's menu SHALL offer to archive it. Archiving SHALL hide the document from the library's
default view, and SHALL NOT delete or change the résumé, its posting, its interview answers, or any
cover letter written from it. An archived document's menu SHALL offer to restore it, which returns
it to the default view unchanged.

Archiving SHALL be owner-scoped. A request for a document that is missing or belongs to another
account SHALL receive the same not-found answer.

#### Scenario: Archiving hides a document without deleting it

- **WHEN** the owner archives a document
- **THEN** it no longer appears in the library's default view, and opening it by its address still
  shows it unchanged

#### Scenario: Restoring returns it

- **WHEN** the owner restores an archived document
- **THEN** it appears in the default view again

#### Scenario: Another account's document cannot be archived

- **WHEN** a caller archives a document they do not own
- **THEN** the request is refused as not found, and nothing changes

### Requirement: Archived documents have their own view

The library's filter row SHALL offer a more control that opens additional views, including
**Archived**. The archived view SHALL show only archived documents, with the origin filter and the
search still applying. The view SHALL be held in the address, so a reload or a shared link restores
it.

#### Scenario: The archived view lists only archived documents

- **WHEN** the owner chooses Archived from the more control
- **THEN** only archived documents are listed, and the address records the view

#### Scenario: The default view excludes archived documents

- **WHEN** the library opens with no view in the address
- **THEN** no archived document is listed
