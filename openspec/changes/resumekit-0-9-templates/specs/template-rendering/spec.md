## ADDED Requirements

### Requirement: Every catalog template is offered in both languages

Every template in the pinned catalog SHALL be offered in the template choosers with its own
thumbnail and picker preview, and with its description and its "what a screener sees" lines in
English and in Spanish.

#### Scenario: A new template in Spanish

- **WHEN** a Spanish-speaking candidate opens the template chooser after an upgrade that adds a
  template
- **THEN** the new template shows its thumbnail, and its description and screening lines in Spanish

#### Scenario: A new template exports

- **WHEN** the candidate picks a new template and downloads the PDF
- **THEN** the PDF is drawn by that template
