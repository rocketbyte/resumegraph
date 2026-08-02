## MODIFIED Requirements

### Requirement: The catalog advertises only capabilities that ship

A plan's advertised inclusions SHALL name only capabilities the product actually has.

The designer's inclusion line SHALL remain accurate now that the designer also formats the
document: it SHALL NOT claim a capability the editor lacks, and SHALL NOT imply free-form design
control, since typeface, ink and size are chosen from curated sets and layout is not editable.

Plans SHALL NOT be differentiated by formatting: every plan has the designer and its formatting,
and `template_export` continues to gate only the export.

#### Scenario: The designer's inclusion line stays true

- **WHEN** the catalog is read
- **THEN** the inclusion naming the designer describes editable templates with a locked layout,
  and claims no free-form design control

#### Scenario: Formatting is not sold separately

- **WHEN** the catalog is read
- **THEN** no plan advertises formatting as an entitlement, and no plan lacks it
