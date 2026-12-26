## ADDED Requirements

### Requirement: The resume states strengths and keeps limits out

The writer SHALL write the part of an answer the candidate did, and SHALL report a limit in `still_missing` instead of writing it in the resume. It SHALL NOT enlarge a claim by leaving the limit out.

#### Scenario: An answer that falls short

- **WHEN** the candidate answers that they train two colleagues and have no direct reports
- **THEN** the resume says they train two colleagues, says nothing about direct reports, does not say they managed them, and the requirement is in `still_missing`

#### Scenario: Work that a superior checks

- **WHEN** a line ends by saying that the candidate's superior reviews the work
- **THEN** the finished resume has the line without that clause

### Requirement: A true count does not cost the resume

The pipeline SHALL accept, in the summary, the number of employers the resume itself lists, and SHALL still refuse any other figure the candidate did not state.

#### Scenario: Two employers

- **WHEN** the summary says "in two companies" and the resume lists two employers
- **THEN** it is accepted, and "in six companies" is sent back

### Requirement: Each skill is listed once

The pipeline SHALL remove from the skills list, in code, an entry that repeats another entry or that is a certification the resume lists.

#### Scenario: A certification repeated as a skill

- **WHEN** the resume lists the certification "Certified Public Accountant (CPA)" and the writer adds the skill "CPA"
- **THEN** the finished resume has it only under certifications

#### Scenario: A skill that is only part of a certification's name

- **WHEN** the resume lists the skill "Python" and a certification with "Python" in its name
- **THEN** both stay
