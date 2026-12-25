# browser-extension Specification

## Purpose

TBD - created by archiving change browser-extension. Update Purpose after archive.

## Requirements

### Requirement: A job posting is saved to the tracker from the browser in one action

The extension SHALL, when the candidate activates it on a page, read that page's job posting and
present an editable form with the role, company, location, work mode, posting link, stage (Saved or
Applied) and posting text. Saving SHALL create the application through the tracker's existing
create endpoint, with fields validated by the same schema the API validates against, and SHALL then
offer to open the application in the app.

#### Scenario: A posting with structured data fills the form

- **WHEN** the candidate activates the extension on a page that publishes a schema.org `JobPosting`
- **THEN** the form shows that posting's title, hiring organisation, location and description

#### Scenario: A page without structured data still starts a form

- **WHEN** the page publishes no `JobPosting`
- **THEN** the form starts from the page's title and link, and every field is editable

#### Scenario: Saving creates the application

- **WHEN** the candidate saves a valid form
- **THEN** one application is created with those fields, and the extension offers to open it

#### Scenario: An invalid field is caught before sending

- **WHEN** a required field is empty or a value is outside what the schema allows
- **THEN** nothing is sent and the field is named

### Requirement: A posting already tracked is recognised

The extension SHALL compare the page's address, ignoring its fragment and tracking parameters, with
the posting links of the candidate's applications, and SHALL offer to open the matching application
instead of creating a second one.

#### Scenario: The same posting twice

- **WHEN** the candidate activates the extension on a posting they already track
- **THEN** the extension shows that it is tracked and offers to open it

### Requirement: The extension reads only what it is asked to, and sends only on save

The extension SHALL read a page only when the candidate activates it on that tab, SHALL hold no
permission to read pages in general, and SHALL send nothing to the API until the candidate saves.
It SHALL store nothing but its own sign-in session.

#### Scenario: Browsing without clicking

- **WHEN** the candidate visits job pages without activating the extension
- **THEN** the extension reads none of them and sends nothing

### Requirement: The extension signs in through the app, once

The extension SHALL sign in by opening the web app's connect page, which hands it a single-use
token only when the candidate is signed in there and only to an extension on the app's allowlist.
The extension SHALL accept a token only from the app's origin, and SHALL then keep its own session
until the candidate signs out of it.

#### Scenario: Connecting

- **WHEN** a signed-in candidate opens the connect page from the extension
- **THEN** the extension is signed in as that candidate without asking for credentials

#### Scenario: An unlisted extension asks for a token

- **WHEN** the connect page is opened for an extension id not on the allowlist
- **THEN** no token is requested or sent, and the page says the extension is not recognised
