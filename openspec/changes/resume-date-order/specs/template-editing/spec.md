# template-editing — Delta

## ADDED Requirements

### Requirement: The editor points out a date that breaks chronological order

The editor SHALL indicate, **on the date field itself**, when that date disagrees with the
résumé's chronological order — not in a separate list the candidate has to go and read.

The indication SHALL explain what was noticed in plain language. The explanation SHALL be available
to a candidate who is not using a pointer, and the MARK itself SHALL be visible without any
interaction at all.

The explanation SHALL NOT be drawn over the document while a field is being typed into: a note
covering the words the candidate is writing is chrome in the way of the work.

#### Scenario: An inverted range is marked where it is

- **WHEN** an entry ends before it starts
- **THEN** the editor marks that entry's date fields and says what it noticed

#### Scenario: An out-of-order entry is marked

- **WHEN** an entry sits above one that started more recently
- **THEN** the editor marks it and says that the most recent comes first

#### Scenario: The mark needs no interaction

- **WHEN** a date disagrees with the order
- **THEN** it is marked without the candidate hovering, focusing or pressing anything

#### Scenario: The explanation does not require a pointer

- **WHEN** a marked field is reached without a pointer
- **THEN** what was noticed is available to the candidate

#### Scenario: The explanation waits while the candidate types

- **WHEN** a field is being typed into
- **THEN** no explanation is drawn over the document, and the mark remains

### Requirement: The editor reports the date without refusing it

The indication SHALL NOT block saving, exporting, or any other action, SHALL NOT change the date,
and SHALL NOT reorder the entries. A candidate whose history genuinely reads that way SHALL be able
to keep it exactly as typed.

#### Scenario: A marked date still saves

- **WHEN** a date is marked and the candidate leaves it as it is
- **THEN** it is stored as typed and the document can still be exported

#### Scenario: Nothing is corrected on the candidate's behalf

- **WHEN** a date is marked
- **THEN** neither the date nor the order of the entries is changed by the product

### Requirement: The marking is editor chrome and never prints

The indication SHALL appear only where the résumé is being edited. The read-only preview and the
exported document SHALL be unchanged by it — no marker, no message, and no attribute that a reader
of the exported file could mistake for content.

#### Scenario: The preview is unmarked

- **WHEN** a résumé with a disagreeing date is shown read-only
- **THEN** no marking appears

#### Scenario: The export is unchanged

- **WHEN** a résumé with a disagreeing date is exported
- **THEN** the output carries no marking and no message
