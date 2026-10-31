# app-shell — Delta

## MODIFIED Requirements

### Requirement: Sidebar identifies the signed-in user and the size of each section

The sidebar SHALL show who is signed in, and SHALL group its links by task under three
labelled headings, each with a divider above the next: **Job search** (Applications, Calendar),
**Workspace** (Documents, Cover letters) and **Your career** (Career profile, Assessments), with the account's plan and remaining quota pinned below them.

Where a section's size is known, its nav row SHALL show that **real count**. A count SHALL be
derived from the owner-scoped summary listings only — never from resume text, answers, or letter
bodies — and a count that cannot be loaded SHALL be **omitted rather than shown as zero**, since a
false zero reads as "you have nothing" when the truth is "we do not know".

The signed-in identity SHALL be drawn from the account profile. The system SHALL NOT display a
name, job title, or role it does not hold; where the profile carries only an email, the displayed
name SHALL be a derivation of that email and nothing further SHALL be asserted about the person.

#### Scenario: Nav rows carry real counts

- **WHEN** the owner has saved documents and cover letters
- **THEN** each of those nav rows shows the actual number of items

#### Scenario: A failed count is omitted, not zeroed

- **WHEN** a section's listing fails to load
- **THEN** that row shows no count at all, and other rows' counts are unaffected

#### Scenario: No invented identity

- **WHEN** the profile carries an email but no name or job title
- **THEN** the sidebar shows a name derived from that email and does not display a job title

#### Scenario: Label and count are announced separately

- **WHEN** a nav row with a count is read by assistive technology
- **THEN** the section name and the count are announced as distinct parts, not run together

#### Scenario: Finding the career profile

- **WHEN** the owner opens the sidebar
- **THEN** Career profile and Assessments sit together under Your career, and Workspace holds only
  Documents and Cover letters
