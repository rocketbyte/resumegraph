# template-compiler Specification

## Purpose

TBD - created by archiving change declarative-templates. Update Purpose after archive.

## Requirements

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

### Requirement: A description can lay skills groups out as a grid

The skills section of a description SHALL accept `groups: grid`, which renders the kit's grid skill
group: each group an entry of the collection, with its category and its skills editable, inside the
kit's grid list. A template SHALL style it only through the kit's custom properties.

#### Scenario: A grid of skills is generated

- **WHEN** a description says `{ section: skills, groups: grid }`
- **THEN** the generated document renders the skills collection inside a `tpl-skill-grid` list,
  each group through the kit's `GridSkillGroup`, and imports nothing for the other group styles

### Requirement: Contact details name their field and may carry icons

Every contact detail a description renders SHALL carry its field's class
(`tpl-contact--phone`, `--email`, `--location` or `--link`) in both the editable and the picture
render. A `contact` or `links` part with `icons: true` SHALL draw an icon before each detail as
generated content with no text, forced to print, so that extracted text holds the detail alone.

#### Scenario: A contact line with icons is generated

- **WHEN** a description says `{ contact: [phone, email], links: true, icons: true }`
- **THEN** each detail's element carries its field's class, the line carries `tpl-contact-icons`,
  and the document imports `kit/contact-icons.css`

#### Scenario: A contact line without icons

- **WHEN** a description omits `icons`
- **THEN** the details still carry their field's classes and no icon is drawn

### Requirement: A description can lay skills groups out as labelled tags

The skills section of a description SHALL accept `groups: tags`, which renders the kit's tag
skill group: each group an entry of the collection with its category as an editable label above
its skills, and its skills as the kit's underlined tags. A template SHALL style it only through
the kit's custom properties. The keyword wrapper kit SHALL accept `tpl-keywords--tags`.

#### Scenario: Labelled tags are generated

- **WHEN** a description says `{ section: skills, groups: tags }`
- **THEN** the generated document renders the skills collection inside a `tpl-skill-tags` list,
  each group through the kit's `TagSkillGroup`, and imports nothing for the other group styles

#### Scenario: An unlabelled run of tags

- **WHEN** a description says `groups: bullets` with the wrapper kit `[tpl-keywords, tpl-keywords--tags]`
- **THEN** the generated wrapper carries both classes and every group renders as bullets in it
