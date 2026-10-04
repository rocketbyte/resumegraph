## ADDED Requirements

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
