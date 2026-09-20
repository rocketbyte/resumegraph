## ADDED Requirements

### Requirement: Every template renders the four supporting sections

Every template in the catalog SHALL render **Achievements**, **Courses**, **Passions** and
**Languages**, in addition to the summary, skills, experience, education and certifications
it already renders.

No template SHALL be an exception. A candidate SHALL NOT lose a section by changing
template, so a template whose reference shows none of the four SHALL still render all four,
placed with the sections it already draws.

A template SHALL read each supporting section from its own field on the `ResumeObject` —
`achievements`, `courses`, `passions` and `languages`. A template SHALL NOT derive a
section by matching the text of a value, because a section that appears only when a
candidate names something exactly right is a section most candidates cannot reach.

Achievements, courses and passions SHALL each be rendered as a **title with a prose
description** and SHALL NOT be rendered as bullets.

#### Scenario: Every template draws all nine sections

- **WHEN** each template in the catalog renders a resume populating every section, while
  authoring
- **THEN** each renders a heading for summary, skills, experience, education,
  certifications, achievements, courses, passions and languages

#### Scenario: A section survives a template change

- **WHEN** a resume holding achievements, courses, passions and languages is rendered under
  one template and then under another
- **THEN** both rendered documents contain every one of those entries

#### Scenario: Languages is read from the resume, not from a skills category

- **WHEN** a resume holds a skills group whose category is `"Languages"` and holds no
  `languages` entries
- **THEN** that group renders among the skills, and the Languages section renders no entry
  from it

### Requirement: A proficiency meter is rendered only from stored values

A template SHALL draw a proficiency meter only where **every step it shows** is rendered
from a value the resume holds. Where no stored value backs one, the template SHALL draw
nothing rather than a proportion no one recorded.

A language's level SHALL be printed as its **word** wherever its meter is drawn, so the
meaning of the section survives for a reader, a parser and a page that prints no marks it
was not given. A meter SHALL NOT be the only expression of a level.

A meter SHALL be hidden from assistive technology, because the level word beside it is the
accessible content.

A template SHALL NOT draw a rating bar for a skill, a chart of time or effort, or any other
mark whose proportions the resume does not hold.

#### Scenario: A language meter renders one step per stored level

- **WHEN** a template that draws a language meter renders a language whose level is
  `advanced`
- **THEN** the meter shows the step corresponding to `advanced` on a five-step scale, and
  the word `Advanced` is printed beside it

#### Scenario: The level is legible without the meter

- **WHEN** a rendered document's text is extracted
- **THEN** each language's level appears as a word

#### Scenario: The meter is not announced

- **WHEN** a rendered language meter is inspected for an accessible name
- **THEN** it has none

#### Scenario: An unbacked chart is drawn as nothing

- **WHEN** a template whose reference shows a chart of time or effort is rendered
- **THEN** the document contains no such chart

## MODIFIED Requirements

### Requirement: A template renders the structured resume without re-parsing it

A template SHALL be a renderer over the `ResumeObject` alone. It SHALL NOT parse free text, SHALL
NOT request additional data, and SHALL NOT make a model call, so that presenting the same resume
in a different template costs no LLM tokens and no re-analysis.

A template SHALL render every section the resume object populates and SHALL omit — rather than
render empty — a section for which the resume holds no data.

This omission SHALL apply to a document being **read**. A document being **authored** SHALL
offer every section the resume object can hold, including one holding nothing, so that a
candidate can put the first entry into a section that is currently empty. A section a
candidate cannot see is a section a candidate cannot fill.

#### Scenario: Switching template costs nothing but a re-render

- **WHEN** a resume is presented in one template and then in another
- **THEN** no model call is made and the underlying resume object is unchanged

#### Scenario: An absent section is omitted, not left empty

- **WHEN** a resume object has no education entries
- **THEN** the rendered document contains no education heading and no empty education block

#### Scenario: An absent section is offered while authoring

- **WHEN** a resume object with no achievements is rendered while authoring
- **THEN** the document offers an Achievements section the candidate can add an entry to

#### Scenario: Optional contact details do not render as placeholders

- **WHEN** a resume object has no email
- **THEN** the contact line renders the details that exist, with no placeholder text and no
  stray separator
