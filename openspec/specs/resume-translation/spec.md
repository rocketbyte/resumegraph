# resume-translation Specification

## Purpose

TBD - created by archiving change resume-translation. Update Purpose after archive.

## Requirements

### Requirement: A resume can be switched to another language from its preview

The preview SHALL offer a Translate menu listing the supported languages by their own names, marking the current language, languages saved for the current content, and outdated ones. Choosing a language SHALL make the resume in that language the main resume shown by the preview, the editor and the export, keeping its template, style and spacing.

#### Scenario: Switching to Spanish

- **WHEN** the owner chooses Español on an English resume
- **THEN** the preview shows the resume in Spanish, and the menu marks Español as current and English as saved

### Requirement: A saved version is reused without cost

Every language a resume has been in SHALL be kept as an internal version, with a content hash and a lineage. Switching to a version whose lineage matches the main resume's current content SHALL make no model call and draw no allowance.

#### Scenario: Back to English after translating

- **WHEN** the owner switches English → Spanish → English without editing
- **THEN** the switch back uses the saved English version, with no model call and no allowance drawn

### Requirement: An edit outdates the other versions

When the main resume's content differs from its saved version, the switch SHALL start a new lineage, and every version of an older lineage SHALL be regenerated when chosen.

#### Scenario: Editing in Spanish, then switching to English

- **WHEN** the owner edits the Spanish resume and switches to English
- **THEN** English is marked outdated beforehand, and switching translates the edited Spanish resume

### Requirement: Only text is translated, and only what changed

The translation SHALL send only translatable text: it SHALL never send or alter names, contact details, URLs, employers, schools, dates or technologies. It SHALL send each distinct string once, and SHALL reuse earlier translations of unchanged strings in either direction, sending only the strings not translated before.

#### Scenario: One edited bullet

- **WHEN** one bullet was edited since the last translation to a language
- **THEN** regenerating that language sends only that bullet to the model
