## ADDED Requirements

### Requirement: Entries can be added from the career profile

When the candidate has a career profile, every entry in a section the candidate can add to SHALL
offer adding entries from that profile. The offer SHALL list the profile's entries of the same
section that are not already on the resume, SHALL let the candidate choose any number of them, and
SHALL insert the chosen entries below the entry it was opened from as candidate additions, in one
undoable step. When no profile entry of that section is missing from the resume, the offer SHALL
say so rather than disappear. A role offered this way SHALL list its bullets, each of which the
candidate MAY leave out before adding.

Opened from a role, the offer SHALL also list the bullets the career profile holds for that same
role — the same employer and start — that the resume's version of it does not carry, and SHALL add
the chosen ones to that role. A role already on the resume SHALL NOT hide the bullets it left out. The offer SHALL be absent when there is no career profile and in the
career profile's own editor. Adding SHALL NOT call a model.

#### Scenario: A role from the profile joins the resume

- **WHEN** the candidate opens the offer from an experience entry and chooses a role the resume
  does not carry
- **THEN** that role is inserted below the entry, and can be edited, moved and removed

#### Scenario: A role is added with only the bullets chosen

- **WHEN** the candidate chooses a profile role and leaves one of its bullets out
- **THEN** the role is added without that bullet

#### Scenario: Bullets join a role the resume already has

- **WHEN** the candidate opens the offer from a role the profile holds with more bullets
- **THEN** the bullets the resume lacks are listed under "More from this role", and the chosen ones
  are added to that role

#### Scenario: What is already there is not offered

- **WHEN** a profile role has the same employer and start as a role on the resume
- **THEN** it is not listed

#### Scenario: Nothing new to add is said, not hidden

- **WHEN** every profile role is already on the resume and the candidate opens the offer
- **THEN** it says every role is already on the resume and offers nothing to add

#### Scenario: No profile, no offer

- **WHEN** the candidate has no career profile
- **THEN** no entry offers adding from it
