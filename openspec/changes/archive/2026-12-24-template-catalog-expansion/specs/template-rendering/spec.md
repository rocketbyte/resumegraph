## ADDED Requirements

### Requirement: Every catalog template is built from the shared kit and holds every section

A template in the catalog SHALL be built from the shared editing components rather than from its
own copies of them, and SHALL render every section the resume can hold — summary, skills,
experience, education, certifications, links, and the languages a skills group names — together
with the candidate's own declared sections, placed in the template's own layout.

A template SHALL NOT draw content the resume does not store. Where its reference shows a portrait
or a company logo, the template SHALL draw initials derived from the name it already prints; where
its reference shows a chart or a proficiency meter, the template SHALL omit it.

#### Scenario: A section the candidate declared

- **WHEN** a resume carrying a custom section is rendered in any catalog template
- **THEN** that section is drawn in the template's own heading and entry style

#### Scenario: A design with a portrait

- **WHEN** a template whose reference shows a portrait is rendered
- **THEN** initials derived from the candidate's name are drawn in its place, and no image is
  requested

#### Scenario: A design with a chart

- **WHEN** a template whose reference shows a time-allocation chart is rendered
- **THEN** no chart is drawn, because no stored value backs one
