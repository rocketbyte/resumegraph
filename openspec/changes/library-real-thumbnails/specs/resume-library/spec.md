## MODIFIED Requirements

### Requirement: The library listing stays summary-only

Listing a candidate's resumes SHALL continue to return identifiers, names, roles, dates, status and
scores, and SHALL NOT return resume text, interview answers, or presentation edits. A resume's
full content — edited or not — SHALL be fetched only by its owner, one resume at a time: when they
open it, or when the library draws that resume's card on their screen.

A document's name is candidate-authored free text and is the only free-text field a listing
carries. It SHALL be length-bounded, SHALL be deleted with the document it titles, and SHALL NOT be
recorded in traces, span attributes, or error reports.

#### Scenario: The list carries no edits

- **WHEN** an owner lists their resumes
- **THEN** no listed item carries edit values or any other resume text

#### Scenario: A name is not telemetry

- **WHEN** a listing or a rename is traced
- **THEN** no span attribute or error report carries the document's name

#### Scenario: A card off screen fetches nothing

- **WHEN** the library lists more resumes than fit on the screen
- **THEN** only the resumes whose cards are on screen are fetched

## ADDED Requirements

### Requirement: A library card shows the resume itself

Each card for a finished resume SHALL show that resume's first page as its template draws it, with
the owner's edits, style and photo, scaled to the card. Until the resume has loaded, and for a
resume with no document, the card SHALL show its template's drawing. The page SHALL be decoration
only: hidden from assistive technology, not focusable and not pressable.

#### Scenario: Two resumes in one template are told apart

- **WHEN** the owner has two finished resumes in the same template with different names
- **THEN** each card shows its own resume's name and content

#### Scenario: A resume with no document

- **WHEN** a card's run is waiting on its interview
- **THEN** the card shows the template drawing and fetches nothing
