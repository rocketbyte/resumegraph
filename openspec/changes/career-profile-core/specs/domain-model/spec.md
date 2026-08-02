## ADDED Requirements

### Requirement: Serializing a résumé to plain text is a domain function

The plain-text serialization of a résumé object SHALL live in the framework-free domain layer, so
that server and client produce **identical text from the same record**.

There SHALL be exactly one such function in the workspace. No surface SHALL carry its own
serialization of a résumé object to text.

Its output SHALL be unchanged by the relocation: the text a candidate copies from the review screen,
and the text a previously-tailored résumé contributes when it is reused, SHALL be byte-identical to
what they were before.

#### Scenario: One definition, reachable from both sides

- **WHEN** the workspace is searched for a résumé-to-text serializer
- **THEN** exactly one exists, it lives in the domain layer, and both the API and the web app import
  it from there

#### Scenario: The text does not change

- **WHEN** a résumé object is serialized after the relocation
- **THEN** the output is identical to the output produced before it

#### Scenario: The domain layer stays framework-free

- **WHEN** the serializer's module is inspected
- **THEN** it imports no framework, no browser API, and no server SDK
