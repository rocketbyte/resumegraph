## MODIFIED Requirements

### Requirement: Structured resume object schema

`libs/core` SHALL define a Zod `ResumeObject` schema — NOT a text blob — with fields:
`name`, `contact` (**optional** email, optional phone, optional location), `links[]`,
optional `headline`, `summary`, `skills`, `experience[]`, `education[]`,
`certifications[]`, and `custom_sections[]`. Each `experience` entry MUST include `company`,
`title`, `start`, `end`, `bullets[]`, and `tech[]`, where `start`/`end` are display strings
(e.g. `"2021-03"`, `"Present"`). The schema MUST be renderable by a template without
re-parsing free text.

`custom_sections[]` SHALL default to empty, so that every résumé written before it existed parses
unchanged and no stored document requires migration. Each entry SHALL carry a heading and its own
entries, and SHALL record that it was authored by the candidate.

`custom_sections` SHALL NOT appear in the schema the writer produces. A section the pipeline cannot
express is a section the pipeline cannot invent.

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

#### Scenario: A resume written before custom sections existed still parses

- **WHEN** a stored `ResumeObject` carrying no `custom_sections` field is parsed
- **THEN** parsing succeeds and `custom_sections` is an empty list

## ADDED Requirements

### Requirement: The presentation overlay expresses structural additions

The overlay SHALL carry, alongside its existing replacements, operations that **append** an entry to
a listed section, **declare** a custom section, and **remove** an entry the overlay itself added.

Each operation SHALL be discriminated by an explicit kind, and the replacement kind SHALL be the
default when no kind is recorded, so that every overlay stored before this requirement existed
continues to parse and to apply with exactly its previous meaning.

An addition SHALL be identified by an identifier minted when it is created, never by its index in
the resulting document. An index is a claim about the base the overlay was written against, and the
base changes whenever the writer runs again.

A removal SHALL only be able to name an addition made by the same overlay. The overlay SHALL have no
way to express the removal of writer-produced content, because the match score and the requirement
audit are derived against that content and a document that can silently lose a grounded role is one
those derivations no longer describe.

Every addition SHALL record its author. Authorship SHALL be stored rather than inferred from the
shape of the operation.

#### Scenario: An overlay of replacements applies exactly as before

- **WHEN** an overlay recorded before structural operations existed is applied
- **THEN** every replacement resolves to the same document it resolved to previously

#### Scenario: An append survives the base gaining an entry

- **WHEN** an overlay appends an entry, and the base résumé is later replaced by one with a
  different number of entries in that section
- **THEN** the appended entry is still present exactly once and is still identifiable

#### Scenario: An overlay cannot remove written content

- **WHEN** an overlay is validated that names a removal not matching one of its own additions
- **THEN** validation refuses it

#### Scenario: An overlay that will not apply still renders a document

- **WHEN** an overlay cannot be applied to the résumé it is stored against
- **THEN** the writer's own résumé is rendered rather than an error, as it is for replacements

### Requirement: A link target is validated in the domain layer

`libs/core` SHALL validate every link target a document carries, and SHALL accept only the `http`
and `https` schemes.

Validation SHALL parse the value rather than compare its prefix, so that whitespace, control
characters, mixed case, and percent-encoding cannot be used to smuggle another scheme past the
check. A document is exported, shared, and reopened outside this product, so an unvalidated target
is a script-injection vector rather than a formatting mistake.

A target that fails validation SHALL be rejected, and the rejection SHALL be reportable to the
surface that supplied it rather than resolved by silently dropping the value.

#### Scenario: A script-scheme target is refused

- **WHEN** a link target using the `javascript` scheme is validated, in any casing or encoding
- **THEN** validation rejects it

#### Scenario: An ordinary web address is accepted

- **WHEN** an `https` address is validated
- **THEN** validation accepts it and the value is preserved exactly as supplied
