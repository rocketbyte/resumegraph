# template-editing — Delta

## ADDED Requirements

### Requirement: A document has a language of its own

The document style SHALL carry an optional language, chosen from the supported locales. A document
with no stored language SHALL be treated as English, so every existing document is unchanged. A new
document SHALL take the candidate's app language as its language when it is created. The editor
SHALL offer a control, with the rest of the document style, to change the document's language; the
change SHALL apply to the preview immediately and SHALL be saved with the style. An unsupported
language SHALL be rejected and nothing stored.

#### Scenario: A new document starts in the app language

- **WHEN** a candidate whose app language is `es` creates a document
- **THEN** the document's language is `es`

#### Scenario: An existing document keeps English

- **WHEN** a document stored before languages existed is opened
- **THEN** it is shown with English printed words, exactly as before

#### Scenario: Changing the language re-renders the headings

- **WHEN** the candidate changes a document's language from `en` to `es` in the editor
- **THEN** the preview's section headings change to Spanish at once, and the choice is still there
  after saving and reopening

#### Scenario: An unsupported language is refused

- **WHEN** a style naming a language that is not supported is submitted
- **THEN** it is rejected and nothing is stored
