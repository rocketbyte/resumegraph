## ADDED Requirements

### Requirement: The template picker shows each template as a real page

The wizard's template picker SHALL show each template as a picture of that template rendering a
sample resume that fills one page at the template's page size, with text at its natural scale. The
pictures SHALL load only when the picker opens. A template without a picture SHALL be shown by its
miniature instead.

#### Scenario: Opening the picker

- **WHEN** the candidate opens Change template on the final step
- **THEN** each template is shown as a filled one-page resume in that template's layout

#### Scenario: A template without a picture

- **WHEN** a template has no preview image
- **THEN** the picker shows its miniature and it can still be chosen
