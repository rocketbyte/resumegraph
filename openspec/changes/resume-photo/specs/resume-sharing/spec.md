## MODIFIED Requirements

### Requirement: The copy holds only what the owner sees and chose to show

The copy SHALL be the finished resume as the owner sees it, with every edit already applied, and
SHALL carry no edits: no hidden or removed entry, and no text an edit replaced, SHALL be in the copy
or in the public response. The owner SHALL choose, per field, whether the viewer sees the email,
the phone, the location, the links and the photo. The recommended defaults SHALL be preselected:
email, phone, location and photo off, links on. Withheld fields SHALL be removed before the copy is
stored. Changing a setting SHALL take effect on the link only when the owner publishes again.

#### Scenario: Contact details hidden by default

- **WHEN** the owner shares a resume whose contact holds an email, a phone and a location, keeping
  the defaults
- **THEN** the stored copy and the public page contain none of the three, and keep the links

#### Scenario: What the owner removed is not published

- **WHEN** the owner hid a role, and rewrote the summary in the editor, and then shares the resume
- **THEN** neither the hidden role nor the original summary is in the stored copy or the public
  response

#### Scenario: Showing a chosen detail

- **WHEN** the owner ticks Email and publishes
- **THEN** the link shows the email and still leaves out the phone and the location

#### Scenario: The photo stays private by default

- **WHEN** the owner shares a resume that has a photo, keeping the defaults
- **THEN** the stored copy and the public page carry no photo, and the portrait slot shows the
  initials

#### Scenario: Showing the photo

- **WHEN** the owner ticks Photo and publishes
- **THEN** the public page shows the photo in the portrait slot
