## ADDED Requirements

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
