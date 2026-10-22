# resume-intake — Delta

## ADDED Requirements

### Requirement: Extraction preserves the document's lines

Text extracted from an uploaded PDF SHALL preserve the document's LINE structure: words drawn on
one line SHALL be returned on one line, and words drawn on different lines SHALL be returned on
different lines.

A line SHALL read left to right regardless of the order the producer emitted its words in, and a
page SHALL read top to bottom.

Words separated by a gap wide enough to read as a COLUMN — a right-aligned date beside a company,
a location beside a school — SHALL be separated more widely than words within a phrase, so that a
reader can tell two fields from one. That separation is a HINT and SHALL NOT be relied on as
structure by anything downstream.

Extraction SHALL NOT introduce a space inside a word that its producer happened to emit as two
runs.

#### Scenario: Separate lines stay separate

- **WHEN** a PDF drawing a name, a headline and a section heading on three lines is extracted
- **THEN** the three arrive on three lines

#### Scenario: A line reads left to right

- **WHEN** a PDF emits a right-aligned date before the company beside it
- **THEN** the extracted line reads the company first and the date after it

#### Scenario: A page reads top to bottom

- **WHEN** a PDF emits a lower line before an upper one
- **THEN** the extracted text carries the upper line first

#### Scenario: A column break is wider than a word space

- **WHEN** a line carries two fields separated by a wide gap
- **THEN** they are separated more widely than words within a phrase

#### Scenario: Jitter does not split a line

- **WHEN** words on one line sit on baselines a fraction apart
- **THEN** they are returned on one line

#### Scenario: A split run is not given a space

- **WHEN** a producer emits a label and its colon as two runs a hair apart
- **THEN** the extracted text carries no space between them

### Requirement: Structure loss is a defect of extraction, not of the reader

Every consumer of an uploaded resume — tailoring and importing alike — SHALL receive the same
line-preserving text, so that no consumer has to reconstruct a structure extraction discarded.

#### Scenario: Tailoring and importing read the same text

- **WHEN** the same PDF is uploaded for tailoring and for importing
- **THEN** both receive text with the document's lines preserved
