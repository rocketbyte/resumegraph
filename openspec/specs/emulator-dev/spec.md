# emulator-dev Specification

## Purpose

TBD - created by archiving change firebase-platform. Update Purpose after archive.

## Requirements

### Requirement: Local emulator suite runs the stack offline

The workspace SHALL provide a Firebase emulator suite covering Auth, Firestore, Cloud Storage,
and Functions, startable with a single command, so the full backend runs locally with no cloud
project or credentials. The emulator SHALL use a `demo-` prefixed project id so it never
contacts production.

#### Scenario: One command starts the suite

- **WHEN** the documented emulator command is run
- **THEN** Auth, Firestore, Storage, and Functions emulators start together against a `demo-`
  project

#### Scenario: No credentials required

- **WHEN** the emulator suite starts with no service-account file present
- **THEN** it runs successfully without contacting any cloud project

### Requirement: Offline tests do not depend on the emulator

The workspace test graph SHALL remain green without the emulator (or Java) running: unit tests
use fakes rather than live Firebase services. The emulator is for interactive development and
later adapter integration tests, not a prerequisite for `nx run-many -t test`.

#### Scenario: Test graph is green without the emulator

- **WHEN** `nx run-many -t test` is run with no emulator process and no Java available
- **THEN** all project tests pass

### Requirement: Documented dev workflow and reset

The workspace SHALL document how to start the emulator, point the app at it via env, and reset
its state, so a new contributor can run and clear the local stack deterministically.

#### Scenario: Contributor can run and reset locally

- **WHEN** a contributor follows the documented steps
- **THEN** they start the emulator, run the API against it, and reset emulator state without
  touching any cloud resource
