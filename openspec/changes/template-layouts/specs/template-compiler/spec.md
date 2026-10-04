# template-compiler (delta)

## MODIFIED Requirements

### Requirement: Templates can be described declaratively and compiled at build time

The compiler SHALL turn each template description (`<id>.template.yaml`, beside the template's CSS)
into the template's React components over the shared kit, written as checked-in, formatted,
deterministic `.tsx` files that state they are generated and from which description. A description
that fails the schema SHALL fail the build with the file and field named.

A description SHALL be a layout tree: rows (children side by side, any number of them) and stacks
(children top to bottom), nested to any depth, whose leaves are the header parts and the resume's
sections. Every container SHALL accept a tag, a class and custom properties, and its size and gap
SHALL be expressed as custom properties applied by zero-specificity defaults, so that the template's
own stylesheet always takes precedence. A description SHALL be able to place a sibling
hand-written component where the format cannot express a piece. Kit class names SHALL be chosen from an enumerated list,
never written as free text.

#### Scenario: A description becomes a component

- **WHEN** the `generate-templates` script runs over `harvard.template.yaml`
- **THEN** it writes `HarvardDocument.tsx` and its entry components, composed of the kit's editable
  components, with a generated-file header

#### Scenario: An invalid description is refused

- **WHEN** a description names a contact field the resume schema does not have
- **THEN** generation fails, naming the file and the path of the field in the layout tree

#### Scenario: Any number of columns, nested

- **WHEN** a description lays out a row of three columns, one of which holds a row of two
- **THEN** it generates a document in which each of those columns is a flow of its own

#### Scenario: One hand-written piece inside a described template

- **WHEN** a description places `{ component: CobaltCrest, from: ./crest.js }` in its layout
- **THEN** the generated document imports that sibling module and renders it with the resume, and
  everything around it is generated

#### Scenario: Every template in the catalog is described

- **WHEN** the 17 templates are described and generated
- **THEN** each renders the same DOM as its hand-written original, apart from the row marker

#### Scenario: Re-described templates are unchanged

- **WHEN** Harvard and Double Column are described as layout trees
- **THEN** their generated documents render the same DOM as before, apart from the row marker

### Requirement: Descriptions can only express what the paginator can break

The schema SHALL refuse a layout the paginator cannot break correctly: a `block` that holds
sections, a row of sections followed by further sections in the same parent, and a section placed
directly in a row of sections rather than in a column.

#### Scenario: Sections after a row of columns are refused

- **WHEN** a description places `education` after a row whose columns hold sections
- **THEN** generation fails, saying a row of sections must be the last thing holding sections

#### Scenario: Sections in a kept-together block are refused

- **WHEN** a header marked `block: true` holds a section
- **THEN** generation fails, saying a block cannot hold sections
