## ADDED Requirements

### Requirement: Résumé entries carry a system-assigned stable identifier

Every individually addressable résumé entry SHALL carry a stable identifier: an experience entry, an
education entry, and a skill group.

The identifier SHALL be assigned by the system when the writer's output is persisted. It SHALL NOT
appear in any prompt, in any model output schema, or in anything a language model produces, so that
assigning it costs no tokens and creates no field a model could get wrong.

The identifier SHALL be stable for the life of the entry: editing the entry's content SHALL NOT
change it, and reordering the entries around it SHALL NOT change it.

The identifier SHALL be optional in the schema, so that a résumé produced before identifiers existed
remains valid and is assigned identifiers on read by a pure function.

#### Scenario: Identifiers are assigned outside the model

- **WHEN** a run's résumé is persisted
- **THEN** each addressable entry carries an identifier, and no prompt or model output schema
  mentions one

#### Scenario: Identity survives content edits

- **WHEN** an entry's text is rewritten
- **THEN** its identifier is unchanged

#### Scenario: A résumé written before identifiers is still valid

- **WHEN** a résumé stored without identifiers is read
- **THEN** it validates, is assigned identifiers by a pure function, and renders unchanged
