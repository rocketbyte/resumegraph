# template-compiler (delta)

## ADDED Requirements

### Requirement: Templates can be described declaratively and compiled at build time

The compiler SHALL turn each template description (`<id>.template.yaml`, beside the template's CSS) into the template's React components over the shared kit, written as
checked-in, formatted, deterministic `.tsx` files that state they are generated and from which
description. A description that fails the schema SHALL fail the build with the file and field named.

#### Scenario: A description becomes a component

- **WHEN** `resume-templates:generate` runs over `harvard.template.yaml`
- **THEN** it writes `HarvardDocument.tsx` and its entry components, composed of the kit's editable
  components, with a generated-file header

#### Scenario: An invalid description is refused

- **WHEN** a description names a contact field the resume schema does not have
- **THEN** generation fails, naming the file and the field

### Requirement: Generated templates cannot drift from their descriptions

CI SHALL regenerate every described template and fail when the result differs from the committed
files, including when a generated file was edited by hand.

#### Scenario: A hand edit is caught

- **WHEN** a generated template file is edited directly and committed
- **THEN** the drift check fails

### Requirement: Compiled and hand-written templates are equal citizens

The registry, the conformance suite, the editor and the PDF export SHALL treat a compiled template
exactly like a hand-written one. A template the format cannot express SHALL remain hand-written.

#### Scenario: Conformance covers both

- **WHEN** the conformance suite runs
- **THEN** it exercises compiled and hand-written templates alike, with no special case

### Requirement: A compiled template replaces a hand-written one only at parity

A compiled template SHALL replace an existing hand-written one only when, for the conformance
fixtures, it renders the same DOM in display and authoring mode and the same PDF text and image.

#### Scenario: Harvard is not swapped until identical

- **WHEN** the compiled Harvard's DOM differs from the hand-written one for any fixture
- **THEN** the hand-written component stays registered
