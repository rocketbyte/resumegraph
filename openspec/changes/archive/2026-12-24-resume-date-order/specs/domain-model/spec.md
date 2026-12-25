# domain-model — Delta

## ADDED Requirements

### Requirement: A resume's dates have a defined chronological order

The domain SHALL provide a pure function that reads a resume and reports where its dates disagree
with the chronological rules the knowledge base already states. It SHALL call no model, perform no
I/O, and return the same answer for the same resume.

It SHALL report a range whose end precedes its start, and entries that are out of
reverse-chronological order within their own section.

Order SHALL be judged by the sequence the entries are DRAWN in, never by the order their paths are
numbered in. A resume the candidate has reordered keeps each entry's original path so that a stored
edit follows the role rather than the position — so the path index records where an entry began,
while this requirement is about where it sits now.

Each report SHALL identify the field by the same PATH the document addresses it by, so a caller can
find the field without knowing the resume's shape.

#### Scenario: A range that ends before it starts is reported

- **WHEN** an entry starts later than it ends
- **THEN** that entry is reported, identifying the field

#### Scenario: Entries out of reverse-chronological order are reported

- **WHEN** an entry starts more recently than the entry above it
- **THEN** the later entry is reported as out of order

#### Scenario: A reordered resume is judged as it is drawn

- **WHEN** entries have been reordered so that their drawn order differs from their path order
- **THEN** they are judged by the drawn order, and an entry whose path index is out of sequence but
  whose position is correct is not reported

#### Scenario: A correctly ordered resume reports nothing

- **WHEN** every section runs most recent first and no range is inverted
- **THEN** nothing is reported

#### Scenario: Experience and education are both checked

- **WHEN** either section is out of order
- **THEN** it is reported, by the same rule

### Requirement: An incomplete or free-form date is not an error

The function SHALL NOT report a date the candidate has not finished typing, nor one written in a
form the comparison cannot read. Only a date it can read and compare SHALL be judged.

A current role SHALL be treated as the most recent point in time, so a role that is current is
never reported as ending before it started, nor as being out of order with a role that ended.

Reporting SHALL be per SECTION: a section whose dates cannot be read SHALL NOT suppress the check
on a section whose dates can.

#### Scenario: An empty date is not an error

- **WHEN** an entry carries no start or no end
- **THEN** nothing is reported for it

#### Scenario: A date in a form the comparison cannot read is left alone

- **WHEN** a date is written in a form the function cannot parse
- **THEN** it is not reported, rather than reported as wrong

#### Scenario: A current role is the most recent point in time

- **WHEN** an entry's end marks it as current
- **THEN** it is not reported as ending before it starts, and a role that ended earlier may sit
  below it without being reported

#### Scenario: A year alone is comparable

- **WHEN** a date carries a year without a month
- **THEN** it is compared by that year rather than ignored
