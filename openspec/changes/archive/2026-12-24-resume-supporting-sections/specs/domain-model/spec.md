## MODIFIED Requirements

### Requirement: Structured resume object schema

`libs/core` SHALL define a Zod `ResumeObject` schema — NOT a text blob — with fields:
`name`, `contact` (**optional** email, optional phone, optional location), `links[]`,
optional `headline`, `summary`, `skills`, `experience[]`, `education[]`,
`certifications[]`, `achievements[]`, `courses[]`, `passions[]` and `languages[]`. Each
`experience` entry MUST include `company`, `title`, `start`, `end`, `bullets[]`, and
`tech[]`, where `start`/`end` are display strings (e.g. `"2021-03"`, `"Present"`). The
schema MUST be renderable by a template without re-parsing free text.

`achievements[]`, `courses[]` and `passions[]` SHALL each be an array of
`{ title, description }`, where `description` is a single string. It SHALL NOT be a list,
because no reference sets these entries as bullets and the record SHALL NOT be able to
express a shape no template draws.

`languages[]` SHALL be an array of `{ name, level }`, where `level` is one of exactly five
values — `native`, `fluent`, `advanced`, `intermediate`, `beginner` — so that a template
rendering a five-step meter renders one step per value rather than a proportion no one
recorded.

All four SHALL default to empty, so that a resume document stored before these fields
existed parses unchanged and requires no migration.

No contact field may be mandatory. A resume whose email did not survive text extraction has
no honest completion, and a required field in that position forces the writer to either
fabricate a value — violating the never-invent constraint — or fail validation repeatedly at
full model cost. Absent contact details SHALL parse successfully and be handled by the
renderer.

#### Scenario: Minimal valid resume object parses

- **WHEN** a `ResumeObject` with `name`, `contact.email`, and one `experience` entry
  (`company`, `title`, `start`, `end`, one `bullet`) is parsed
- **THEN** parsing succeeds

#### Scenario: Missing email parses rather than forcing fabrication

- **WHEN** a `ResumeObject` whose `contact` carries no `email` is parsed
- **THEN** parsing succeeds and `contact.email` is undefined

#### Scenario: Experience without a company is rejected

- **WHEN** an `experience` entry omits `company`
- **THEN** parsing fails with a validation error identifying `company`

#### Scenario: A resume stored before the supporting sections existed still parses

- **WHEN** a `ResumeObject` carrying none of `achievements`, `courses`, `passions` or
  `languages` is parsed
- **THEN** parsing succeeds and all four are empty arrays

#### Scenario: An achievement description is a single string

- **WHEN** an `achievements` entry whose `description` is an array of strings is parsed
- **THEN** parsing fails with a validation error identifying `description`

#### Scenario: A language level off the scale is rejected

- **WHEN** a `languages` entry whose `level` is `"C1"` is parsed
- **THEN** parsing fails with a validation error identifying `level`

### Requirement: Tailored resume result schema

`libs/core` SHALL define a Zod `TailoredResume` schema of exactly
`{ resume_object: ResumeObject, changes: string[], still_missing: string[] }`. Content that
cannot be honestly grounded MUST be representable in `still_missing` rather than forced into
`resume_object`.

The `resume_object` the writer produces SHALL NOT be able to express `custom_sections`,
`achievements`, `courses`, `passions` or `languages`. A section the pipeline cannot express
is a section the pipeline cannot invent, so every entry in these fields is known to have
come from the candidate. Omitting them SHALL also leave the JSON Schema sent to the provider
unchanged, so the fields cost no tokens.

#### Scenario: Result carries the structured object and audit trail

- **WHEN** a `TailoredResume` with a valid `resume_object`, a non-empty `changes`, and a
  `still_missing` list is parsed
- **THEN** parsing succeeds and `resume_object` is a `ResumeObject`

#### Scenario: The writer cannot express a supporting section

- **WHEN** the JSON Schema derived from `TailoredResume` is inspected
- **THEN** its `resume_object` declares no `achievements`, `courses`, `passions` or
  `languages` property

#### Scenario: A writer resume widens to a full resume object

- **WHEN** a `TailoredResume`'s `resume_object` is widened to a `ResumeObject`
- **THEN** `achievements`, `courses`, `passions`, `languages` and `custom_sections` are all
  empty arrays
