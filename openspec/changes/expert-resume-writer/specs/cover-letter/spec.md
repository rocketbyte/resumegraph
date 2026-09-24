## ADDED Requirements

### Requirement: A cover letter states only the candidate's figures

The cover letter writer SHALL verify, without a model call, that every figure in the letter's
paragraphs appears in the resume text, the candidate's answers or the posting's keywords. A
violation SHALL be returned to the writer within its bounded repair budget, identified by
paragraph only. The letter's system prompt SHALL carry the knowledge base's keyword, impact and
field-expertise rules, rendered by `buildGuide`, and not the résumé layout rules.

#### Scenario: An invented figure in a letter is sent back

- **WHEN** the letter writer returns a paragraph with a figure the candidate never stated
- **THEN** it is asked to correct that paragraph, and the correction contains no resume text
