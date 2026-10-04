## ADDED Requirements

### Requirement: Skills, certifications and languages print in aligned columns

A template SHALL NOT print several skills groups, or several certifications, as one comma-separated
run. Skills groups laid out as a grid SHALL print one row per group, the group's category in a
label column of fixed width and its skills in a grid of columns, one skill per cell, with no
separator characters and no borders; in a column too narrow for two cells the category SHALL print
above its skills, one skill per line. Each skill SHALL be its own list item. Certifications SHALL
print one per line. A language's name, level word and meter SHALL each occupy a column of their
own, so that the levels and meters of different languages line up.

Every editing capability SHALL remain: each skills group is an entry with a rail, space, move and
remove; its category and each skill are editable; a skill is added and removed on its own.

#### Scenario: Two skills groups in a wide column

- **WHEN** a resume with the groups "Marketing" (four skills) and "Analysis" (two skills) is
  rendered in a template that lays skills out as a grid, in its main column
- **THEN** "Marketing" and "Analysis" each head a row, the six skills are six list items in cells,
  and the section's text holds no comma

#### Scenario: The same groups in a sidebar

- **WHEN** the same groups are rendered in a sidebar narrower than two cells
- **THEN** each category prints as a subheading over its skills, one skill per line

#### Scenario: Certifications are a list

- **WHEN** a resume with three certifications is rendered in any catalog template
- **THEN** each certification is its own list item, and none is joined to another by a comma

#### Scenario: Language levels line up

- **WHEN** a resume lists English (native) and Spanish (intermediate)
- **THEN** both level words start at the same horizontal position, and so do both meters

### Requirement: Recorded space moves the first supporting entry

Recorded space SHALL move the first achievement, course or passion under a heading, every
first-row cell of their two-column variant, and the first language, added below the heading's own
margin rather than collapsed into it. With no recorded space they SHALL sit where they did.

#### Scenario: Space on the first achievement

- **WHEN** 20px of space is recorded on the first achievement under its heading
- **THEN** the achievement moves down 20px and the heading does not move
