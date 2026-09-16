# template-rendering — Delta

## ADDED Requirements

### Requirement: A template prints its fixed words in the document's language

Every template SHALL draw its section headings and its display of the `Present` token from the
shared printed-word table, in the document's language, and SHALL NOT hard-code a printed word. The
same presentation SHALL produce the same words in the editor and in the export, and the sheet SHALL
declare the document's language. A template added later SHALL satisfy this without further
configuration.

#### Scenario: Every template prints Spanish headings

- **WHEN** each template renders a résumé whose document language is `es`
- **THEN** every section heading it prints is the Spanish term from the table

#### Scenario: The sheet declares its language

- **WHEN** a document whose language is `es` is rendered
- **THEN** the sheet's `lang` is `es`, whatever the app language

#### Scenario: The export uses the document's language

- **WHEN** the export renders a presentation whose style names `es`
- **THEN** the printed file carries the Spanish headings
