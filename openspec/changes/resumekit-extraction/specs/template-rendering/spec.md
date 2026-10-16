## MODIFIED Requirements

### Requirement: The template catalog is framework-free data

`@resumekit/schema` SHALL define the set of available resume templates as **data**, and `libs/core`
SHALL re-export it unchanged. Each entry carries a stable identifier, a display name, a one-line
description, the page size it is designed for, and the ATS properties it guarantees. The catalog
SHALL depend on nothing but `zod`: no React, no editor library, no rendering code. That way the same
catalog is readable by the API, the web app, and any future render service.

A template identifier SHALL be validated by a schema derived from the catalog, so that an
identifier absent from the catalog cannot be stored or requested.

The catalog SHALL name exactly one **default** template, used when a resume has never had one
chosen for it.

#### Scenario: Every catalog entry is complete

- **WHEN** the catalog is read
- **THEN** every entry has a non-empty name, a non-empty description, a page size, and at least
  one stated ATS property

#### Scenario: An unknown template identifier is refused

- **WHEN** an identifier that is not in the catalog is validated
- **THEN** validation fails

#### Scenario: The default template exists in the catalog

- **WHEN** the default template identifier is read
- **THEN** it resolves to a catalog entry

#### Scenario: The catalog imports no framework

- **WHEN** the template module's imports are inspected
- **THEN** they are limited to `zod` and other modules of `@resumekit/schema`

#### Scenario: Core exposes the same catalog

- **WHEN** the catalog is imported from `@cvgs/core` and from `@resumekit/schema`
- **THEN** both are the same object
