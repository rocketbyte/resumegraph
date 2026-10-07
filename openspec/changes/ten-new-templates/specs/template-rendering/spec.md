## MODIFIED Requirements

### Requirement: The catalog offers more than one template, each with its own guarantees

The catalog SHALL contain more than one template, and each SHALL state **its own** ATS guarantees
rather than inheriting another's.

A guarantee SHALL describe what that template's renderer actually does. A template whose layout is
not single-column SHALL NOT claim to be.

A template whose design is not built to be read by a screening system SHALL say so plainly in its
guarantees, and SHALL NOT be shown on any surface that promises every template it shows is easy
for hiring software to read.

#### Scenario: Each template states guarantees true of itself

- **WHEN** the catalog is read
- **THEN** every template carries its own non-empty list of ATS guarantees

#### Scenario: A multi-column template does not claim a single column

- **WHEN** a template renders any part of its content in visual columns
- **THEN** its guarantees do not claim a single column, and instead state how a parser reads it

#### Scenario: A design for a reader discloses it

- **WHEN** the guarantees of Prism, Hipster or Portrait are read
- **THEN** one of them states that the template is not built for screening systems
- **AND** the marketing gallery, whose heading promises every template shown is easy for hiring
  software to read, does not show it

## ADDED Requirements

### Requirement: The catalog offers ten designs reproduced from published LaTeX references

The catalog SHALL include `crimson`, `engineer`, `split`, `academic`, `alta`, `prism`, `hipster`,
`scholar`, `portrait` and `curve`, each reproducing the reference recorded for it in
`docs/template-references/`, on a US-Letter page. No template's name or description SHALL name the
author or the project of the design it follows.

Each SHALL place every section of the résumé — summary, experience, education, skills,
achievements, courses, languages, certifications, passions, custom sections, contact details and
links — even where its reference has none, and SHALL meet the editing contract
(`docs/template-contract.md`).

Skills SHALL NOT print as a comma-separated run: each skill is a unit of its own, under its
category where the reference labels groups. Skill rating bars, charts and logos SHALL NOT be drawn;
a photograph SHALL be drawn as the candidate's initials.

#### Scenario: Every section is offered

- **WHEN** any of the ten is opened for editing on a résumé with every section filled
- **THEN** every section is drawn as a renameable section with its own rail

#### Scenario: Skills are units, not a comma run

- **WHEN** a résumé with the group "Languages" holding "Java", "Python" and "Go" is rendered in
  any of the ten
- **THEN** each of the three skills is its own element, and no element's text reads
  "Java, Python, Go"

#### Scenario: What the résumé does not hold is not drawn

- **WHEN** a template whose reference shows skill bars, a chart, logos or a photograph is rendered
- **THEN** no bar, chart or logo is drawn, and the photograph's slot holds the initials

### Requirement: The marketing site links only the stylesheets of the templates it shows

The static build SHALL write the templates' shared stylesheet and each template's own stylesheet
as separate files. A site that shows some templates SHALL link the shared sheet and the sheets of
exactly the templates it shows, and its stylesheet budget SHALL be measured over those.

#### Scenario: A catalog template the gallery does not show costs the site nothing

- **WHEN** a template is added to the catalog and not to the gallery
- **THEN** the stylesheets the marketing pages link, and their measured size, are unchanged
