## ADDED Requirements

### Requirement: The editor edits a document supplied by its caller

The editing surface SHALL take the résumé it edits, the presentation it displays it with, and the
means of saving, **from its caller**. It SHALL NOT fetch a run, and SHALL NOT assume the document it
edits is derived from one.

A caller that edits a **tailored résumé** SHALL continue to supply the writer's output plus an
overlay, and SHALL continue to save an overlay — so the writer's output stays intact underneath and
an edit stays reversible, exactly as before.

A caller that edits a document with **no generated output underneath it** SHALL supply that document
and save it directly, and SHALL NOT be required to express its content as a difference against
another document.

This SHALL be a change of what the editor depends on and SHALL NOT change what it does: the editing
behavior, the rendered output, and the guarantees of the tailored-résumé path SHALL be unchanged,
demonstrated by the existing editor tests passing without modification.

#### Scenario: The editor does not fetch

- **WHEN** the editing surface's source is inspected
- **THEN** it receives its document, presentation, and save function as inputs and performs no fetch
  of its own

#### Scenario: The tailored path is unchanged

- **WHEN** a candidate edits a tailored résumé
- **THEN** the writer's output is preserved underneath, an overlay is saved, and the behavior is
  identical to before this change

#### Scenario: A document with nothing underneath is edited directly

- **WHEN** a caller supplies a document that was not generated from anything
- **THEN** edits change that document, and the caller is not required to store them as a difference

#### Scenario: The refactor is behavior-preserving

- **WHEN** the editor's existing test suite is run against the refactored surface
- **THEN** it passes without modification
