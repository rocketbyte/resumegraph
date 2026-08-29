## ADDED Requirements

### Requirement: A template supplies entry components and no collection behaviour

A template SHALL declare an **entry component per collection shape** it renders. An entry component
SHALL receive the item's values and the path prefix that addresses them, and SHALL render markup
only.

An entry component SHALL NOT be able to add, remove, hide, or move anything. It SHALL be handed no
mutator and SHALL have no route to one, so that a template cannot acquire behaviour by reaching
past its interface.

Adding, removing, hiding and moving SHALL be implemented **once**, outside every template, and
SHALL render no markup of their own beyond the chrome the editing capability defines.

Adding a new collection to the product SHALL NOT require editing a template's iteration, and
adding a new template SHALL NOT require restating any collection's behaviour.

#### Scenario: A template cannot mutate a collection

- **WHEN** the files under a template's directory are inspected
- **THEN** none of them imports or receives an add, remove, hide, or move operation

#### Scenario: Behaviour is defined once

- **WHEN** the implementations of adding an item to a collection are counted across the workspace
- **THEN** there is exactly one, and every template and every collection uses it

#### Scenario: A candidate's own section renders in the template's style

- **WHEN** a candidate declares a custom section and it is rendered in each template
- **THEN** its entries are drawn in that template's own entry pattern, not in a shared neutral one

## MODIFIED Requirements

### Requirement: A template renders the structured resume without re-parsing it

A template SHALL be a renderer over the `ResumeObject` the writer produced, with the candidate's
overlay applied. Switching templates SHALL be a data operation that costs no model call and loses
no edit.

A template SHALL NOT hard-code which collections the document contains, nor how each one is
iterated. It SHALL declare what an item of each shape looks like, and the collection layer SHALL
decide which items exist, in what order, and what may be done to them.

A section for which the resume holds nothing SHALL be omitted rather than rendered empty, and an
entry whose fields are all unfilled SHALL be omitted from the export.

The read-only document and the export renderer SHALL NOT load any editing or drag-and-drop code.

#### Scenario: Switching templates preserves every edit

- **WHEN** a candidate switches template after editing
- **THEN** every edit, addition and ordering is preserved, and no model call is made

#### Scenario: The read-only path carries no editor

- **WHEN** the read-only document bundle is inspected
- **THEN** it contains no drag-and-drop library and no authoring control
