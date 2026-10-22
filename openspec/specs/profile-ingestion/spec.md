# profile-ingestion Specification

## Purpose

TBD - created by archiving change global-resume-sync. Update Purpose after archive.

## Requirements

### Requirement: Adding a resume adds the resume its owner sees

Adding a finished run to the career record SHALL merge the resume with the owner's edits applied and only finished entries kept, not the writer's unedited draft.

#### Scenario: An email typed in the editor reaches the record

- **WHEN** the owner sets an email in the editor and adds the resume to a record that has none
- **THEN** after applying the merge the record holds that email

#### Scenario: An unfinished entry is not added

- **WHEN** the resume holds an added role with no title yet
- **THEN** that role is not added to the record

### Requirement: The merge covers every field of the resume

The merge SHALL add every detail the record lacks: contact details, headline, summary, a matched role's location, and renamed section headings. It SHALL combine links, achievements, courses, passions, languages and custom sections without duplicates, compared under normalised keys. It SHALL compose no text: every string in the result appears in one of the inputs.

#### Scenario: A resume that only adds contact details and sections

- **WHEN** the incoming resume adds a phone, a language and a custom section the record lacks
- **THEN** the proposal reports three new details, and applying it adds all three

#### Scenario: A formatting difference is not new information

- **WHEN** the two emails differ only in case, or two phones only in formatting
- **THEN** nothing is added and nothing is asked

### Requirement: The person resolves a detail both sources state differently

When both the record and the incoming resume state a name, email, phone or location, and the two values differ, the merge SHALL report a conflict scoped to `profile` with both values. The record's value SHALL stand until the person chooses the incoming value.

#### Scenario: Two different emails

- **WHEN** the record holds one email and the resume another
- **THEN** the proposal lists an email conflict with both values, and applying with `keep: incoming` updates the record
