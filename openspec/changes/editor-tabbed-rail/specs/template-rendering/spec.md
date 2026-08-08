## MODIFIED Requirements

### Requirement: The template catalog is framework-free data

`libs/core` SHALL define the set of available resume templates as **data**: each entry carries a
stable identifier, a display name, a one-line description, the page size it is designed for, **the
number of columns its body is laid out in**, and the ATS properties it guarantees. The catalog SHALL
depend on nothing but `zod` — no React, no editor library, no rendering code — so that the same
catalog is readable by the API, the web app, and any future render service.

The column count SHALL be **structured data**, not derived by reading the guarantee text. A
guarantee is a sentence written for a candidate; a value read out of one would become wrong the
first time it was reworded, in a claim a screening system depends on.

The column count SHALL agree with what that template's renderer actually does, and with what its
guarantees say in words.

A template identifier SHALL be validated by a schema derived from the catalog, so that an
identifier absent from the catalog cannot be stored or requested.

The catalog SHALL name exactly one **default** template, used when a resume has never had one
chosen for it.

#### Scenario: Every catalog entry is complete

- **WHEN** the catalog is read
- **THEN** every entry has a non-empty name, a non-empty description, a page size, a column count,
  and at least one stated ATS property

#### Scenario: The column count agrees with the guarantees

- **WHEN** a template states two columns in its guarantees
- **THEN** its structured column count is two, and the reverse holds for a single-column template

#### Scenario: An unknown template identifier is refused

- **WHEN** an identifier that is not in the catalog is validated
- **THEN** validation fails

#### Scenario: The default template exists in the catalog

- **WHEN** the default template identifier is read
- **THEN** it resolves to a catalog entry

#### Scenario: The catalog imports no framework

- **WHEN** the template module's imports are inspected
- **THEN** they are limited to `zod` and other framework-free modules of `libs/core`

### Requirement: The offered templates are served to the client

The API SHALL expose the resolved templates so the editor renders the same list the operator
configured.

The response SHALL carry no personal data and SHALL be identical for every caller, since it
describes the product rather than any account.

#### Scenario: The editor is served the resolved list

- **WHEN** the templates are requested
- **THEN** the response carries each offered template's identifier, name, description, page size,
  column count, ATS guarantees, and its emphasis and badge when configured

#### Scenario: The response is not owner-scoped

- **WHEN** two different accounts request the templates
- **THEN** both receive the same list, and it contains no resume text, identifier, or account data
