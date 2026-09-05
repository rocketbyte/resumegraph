## MODIFIED Requirements

### Requirement: Resumes section lists the user's saved tailored resumes

The Resumes section SHALL list the signed-in user's tailored resumes, most recent first, showing
per entry a target role, a match-score indicator, a created date, and status. The list SHALL be
scoped to the caller and SHALL be sourced from summary data that does not include resume text or
interview answers.

The match-score indicator SHALL show the **post-tailoring** score for an entry whose run has
finished, and the pre-tailoring score for one that has not. An entry SHALL make clear which of the
two it is showing, so a finished resume and an in-flight one are not read as the same measurement.

Opening a saved resume SHALL present the same post-tailoring score the list showed for it.

Each listed entry SHALL show a **miniature of the template that resume is presented in** — a
drawing of the template's layout, not a rendering of the candidate's document — so a candidate with
several resumes can tell them apart by sight rather than by reading every title. The miniature
SHALL be the same drawing the template chooser shows for that template, so a card and the chooser
cannot disagree about what a template looks like.

An entry whose resume has no chosen template SHALL show the **default template's** miniature rather
than an empty frame, because every resume renders through a template whether or not its owner has
opened the designer, and a blank card would describe a document that does not exist.

The miniature SHALL carry no resume text: it is drawn from the template identifier alone, so
listing a candidate's resumes SHALL NOT begin disclosing their documents.

#### Scenario: Saved resumes are listed newest first

- **WHEN** a signed-in user with prior runs opens the Resumes section
- **THEN** their tailored resumes are listed most recent first with role, match score, date, and
  status

#### Scenario: The list is summary-only

- **WHEN** the Resumes list renders
- **THEN** it uses summary fields only and does not display resume text or interview answers

#### Scenario: A finished resume shows its tailored score

- **WHEN** a listed entry's run has produced a tailored resume
- **THEN** the entry's match-score indicator shows the post-tailoring score

#### Scenario: An unfinished run shows the original score

- **WHEN** a listed entry's run has not produced a tailored resume
- **THEN** the entry's match-score indicator shows the pre-tailoring score

#### Scenario: The two are distinguishable

- **WHEN** an entry shows a match-score indicator
- **THEN** it is apparent whether the number measures the original resume or the tailored one

#### Scenario: The saved resume agrees with the list

- **WHEN** the user opens a finished resume from the list
- **THEN** the score shown is the same post-tailoring score the list showed for that entry

#### Scenario: An entry shows the template it is presented in

- **WHEN** the Resumes list renders an entry whose resume has a chosen template
- **THEN** that entry shows that template's miniature, the same drawing the chooser shows

#### Scenario: An entry with no chosen template shows the default

- **WHEN** the Resumes list renders an entry whose resume has no chosen template
- **THEN** that entry shows the default template's miniature rather than an empty frame

#### Scenario: The miniature discloses no resume

- **WHEN** an entry's miniature is drawn
- **THEN** it is drawn from the template identifier alone and contains no resume text

