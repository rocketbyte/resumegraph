## ADDED Requirements

### Requirement: A cover letter can be downloaded as a PDF

A stored cover letter SHALL be downloadable as a PDF of the page it is shown as. The file SHALL be
produced by the service that renders resumes, from the same component the letter view draws, so
that what is downloaded is what was shown.

The request SHALL be authenticated and owner-scoped: a letter that does not exist and a letter
belonging to another account SHALL be answered identically. It SHALL require the `template_export`
entitlement, checked on the server, and SHALL consume no allowance and make no model call. A
rendered file SHALL be stored private and owner-scoped with the same retention as a resume export,
and SHALL be returned over the authenticated request rather than through a signed URL.

The file SHALL be drawn in a supplied typeface, SHALL carry a real text layer, and SHALL carry the
letter's margins on every page. The date line SHALL NOT depend on where the file was rendered.

#### Scenario: An entitled owner downloads a letter

- **WHEN** the owner of a letter asks to download it
- **THEN** a PDF of that letter is returned
- **AND** asking a second time returns the stored file without rendering again

#### Scenario: A letter of another account

- **WHEN** an account asks to download a letter it does not own
- **THEN** the answer is "not found", the same as for a letter that does not exist

#### Scenario: A plan without exporting

- **WHEN** an account whose plan does not grant `template_export` asks to download a letter
- **THEN** the request is refused, naming the entitlement and the cheapest plan that grants it
- **AND** nothing is rendered

#### Scenario: A letter longer than one page

- **WHEN** a letter runs onto a second sheet
- **THEN** every sheet carries the letter's margins
