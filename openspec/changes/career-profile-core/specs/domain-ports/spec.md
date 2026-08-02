## ADDED Requirements

### Requirement: Career profile persistence sits behind a port

`libs/core` SHALL define a `CareerProfileStore` interface through which the career profile is read,
written, and deleted, so that use-cases and routes depend on the interface and never on a database
SDK. The interface SHALL be framework-free, and `libs/core` SHALL remain dependency-free apart from
its existing schema library.

Every operation SHALL be **owner-scoped by construction**: the account is a required argument, and
there SHALL be no operation that returns a record for an unspecified owner or for more than one.

The write operation SHALL express **optimistic concurrency**: it takes the version the caller based
its write on, and it SHALL signal a conflict rather than overwriting a record that has since moved.

The port SHALL be named so that it is never confused with the existing account-profile port: the two
persist different records with different lifetimes, and both are reachable from the same composition
root.

#### Scenario: Routes depend on the interface, not the database

- **WHEN** the career-profile route source is inspected
- **THEN** it depends on the `CareerProfileStore` interface from `@cvgs/core` and imports no
  database SDK

#### Scenario: An owner is always required

- **WHEN** the port's operations are inspected
- **THEN** each takes the owning account as an argument, and none returns records for more than one
  owner

#### Scenario: A conflicting write is signalled, not applied

- **WHEN** a write is attempted against a version that is no longer current
- **THEN** the port signals a conflict and the stored record is unchanged

#### Scenario: The two profile ports are distinguishable

- **WHEN** the composition root wires both the account-profile port and the career-profile port
- **THEN** their names differ without abbreviation, and neither can be passed where the other is
  expected
