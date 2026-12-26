## ADDED Requirements

### Requirement: A thin first draft is asked for once more

The pipeline SHALL send a first draft back once when a role has fewer bullets than its limit while a figure of the resume's experience is missing from the draft, or when the summary names fewer than two of the must-haves the candidate has proven. It SHALL NOT ask again, and SHALL deliver the first draft when no better honest one follows.

#### Scenario: Room and a lost figure

- **WHEN** the first draft gives a role three of its five bullets and leaves out a line with a figure
- **THEN** the writer is asked once to add what was left out, and every honesty check applies to its answer

#### Scenario: Nothing more to say

- **WHEN** a role has fewer bullets than its limit and the draft holds every figure of the resume
- **THEN** no second draft is asked for

#### Scenario: A required skill missing from the summary

- **WHEN** the posting requires Excel, the resume lists it, and the summary names no must-have
- **THEN** the writer is asked once to name it

### Requirement: A role keeps its employer

The pipeline SHALL give a role whose employer is only its own title the employer the record states for it.

#### Scenario: An internship without its firm

- **WHEN** the writer gives "Audit Intern" as both title and employer, and the record has one role with that title and start
- **THEN** the finished resume names that role's employer
