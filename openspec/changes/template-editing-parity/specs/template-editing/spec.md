## ADDED Requirements

### Requirement: Every template offers the same editing controls

Every registered template SHALL offer the same editing controls. The controls SHALL be provided by
shared components, and a template SHALL decide only where they sit and how they look. In the
editor, every template SHALL:

- draw each named section (summary, skills, experience, education, certifications) with its own
  rail and adjustable space above it;
- render experience and education entries as collection items, which can be added, moved and
  removed, with their own rails;
- let every skill be edited, and offer an add when the section is empty — as containers with their
  own rails where the template prints the group's category, and as a flat list where it does not,
  since a box around something the page does not show matches nothing;
- offer every contact field (email, phone, location) while the document is being authored, filled
  or not;
- add the recorded space to the margins of its sections and entries, so that a gap which is set is
  drawn and one which is not set changes nothing.

A container in a column against the page's right edge SHALL show its rail in the right margin
rather than over another column.

#### Scenario: A section in any template can be spaced

- **WHEN** the candidate points at the Experience section in any template
- **THEN** its rail offers "Space above Experience"
- **AND** dragging that control moves the section down by the space recorded

#### Scenario: An entry's recorded space is drawn

- **WHEN** an experience entry carries a recorded gap in any template
- **THEN** the entry sits lower by exactly that gap, including when it is the first entry under its
  heading

#### Scenario: A document with no recorded space is unchanged

- **WHEN** a document with no recorded space is rendered in any template
- **THEN** every block is at the position it had before this change

#### Scenario: A rail in the right-hand column

- **WHEN** the candidate points at a container in Meridian's sidebar or Cobalt's main column
- **THEN** its rail appears in the page's right margin

#### Scenario: A new template is held to the contract

- **WHEN** a template is added to the registry
- **THEN** the conformance spec checks it for section rails, collection skills groups, contact
  fields and margins that carry the space, and fails if any is missing
