# skills-assessments — Delta

## MODIFIED Requirements

### Requirement: Topics come from the career profile's skills

The web application SHALL list Assessments as the last row of the sidebar's Workspace group,
linking to `/assessments`. That page SHALL list one topic per skill in the owner's career
profile, drawn from its skills groups: trimmed, without empties or items over 60 characters,
deduplicated by a case-, accent- and whitespace-insensitive key keeping the first spelling, in
profile order, and at most 40. Topics SHALL be derived without a model call. Each topic SHALL
show its best score, or that it has not been taken, and its number of attempts. A topic the owner
has a result for but which is no longer in the profile SHALL still be listed with that result.
The page SHALL offer the next untaken topic as its one primary action, and SHALL show milestones at
1, 5 and 10 tests and at every topic, derived from the listed results and never stored.

#### Scenario: A profile with skills

- **WHEN** the owner, whose career profile lists "TypeScript", "typescript " and "Kubernetes",
  opens Assessments
- **THEN** two topics are shown, "TypeScript" and "Kubernetes", each marked not taken

#### Scenario: No career profile yet

- **WHEN** an owner without a career profile opens Assessments
- **THEN** the page says the first tailored resume creates the profile the topics come from, and
  links to tailoring

#### Scenario: A skill removed after a result

- **WHEN** the owner removes "Kubernetes" from their profile after scoring 75% on it
- **THEN** Assessments still lists Kubernetes with 75% and offers Retake

#### Scenario: Nothing taken yet

- **WHEN** the owner opens Assessments with no test taken
- **THEN** a Next up card with Avo offers the first skill as the one primary action, and each skill
  shows its own coloured tile

#### Scenario: Reaching a milestone

- **WHEN** the owner has taken five tests of twelve
- **THEN** the 1 and 5 milestones are reached and the page says how many more reach 10

#### Scenario: Every skill tested

- **WHEN** every topic has a result
- **THEN** the Next up card celebrates that and offers no test
