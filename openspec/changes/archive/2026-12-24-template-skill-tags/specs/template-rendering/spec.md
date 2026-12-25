## ADDED Requirements

### Requirement: Skills print as underlined tags where the reference draws them

Timeline, Stylish, Creative, Double Column and Double Column with Logos SHALL print each skill as
its own list item standing on a rule as wide as the skill and its padding, several to a row,
wrapping onto further rows. Stylish SHALL print each group's category above its tags; the other
four SHALL print every group's skills as one run with no category, as their references do. Each
skill SHALL extract from the printed PDF as a unit of its own, never joined to its neighbour by a
single space.

Every editing capability SHALL remain: each skill is edited, added and removed on its own, and in
Stylish each group is an entry with a rail, space, move and remove, and an editable category.

#### Scenario: One run of tags

- **WHEN** a resume with the groups "Marketing" (four skills) and "Analysis" (two skills) is
  rendered in Timeline
- **THEN** the six skills are six list items in one wrapping run, each with its own bottom rule,
  and neither category is printed

#### Scenario: Labelled groups

- **WHEN** the same resume is rendered in Stylish
- **THEN** "Marketing" and "Analysis" each print above their own tags, and each group is an entry

#### Scenario: A parser reads one skill at a time

- **WHEN** a template printing tags is exported to PDF and its text extracted
- **THEN** "Microsoft Excel" and "Data Analysis" are separate units of text rather than one line
  reading "Microsoft Excel Data Analysis"
