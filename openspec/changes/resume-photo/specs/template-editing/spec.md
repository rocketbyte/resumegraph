## ADDED Requirements

### Requirement: The candidate can give the resume a photo

A resume SHALL have at most one photo, stored in its presentation and never in the resume itself.
Every template with a portrait slot SHALL let the candidate add, change and remove it in the
editor, and SHALL draw it in the editor, every read-only view and the PDF. Without a photo the slot
SHALL show the candidate's initials.

#### Scenario: Adding a photo

- **WHEN** the candidate presses the portrait slot of any template that has one and chooses a
  photo
- **THEN** the photo shows in the slot, the resume saves, and the PDF prints it in the same place

#### Scenario: Removing the photo

- **WHEN** the candidate removes the photo
- **THEN** the slot shows the initials again and the resume saves without a photo

#### Scenario: A file that is not a photo

- **WHEN** the candidate chooses a PDF or a text file
- **THEN** nothing is stored and they are told to choose a JPEG, PNG or WebP image

### Requirement: A stored photo is a small image with nothing else in it

The browser SHALL prepare a chosen photo before it is stored: a centred square, upright, at most
512 pixels a side, re-encoded so that none of the original file's metadata is kept. The server
SHALL accept a photo only as a `data:` URL of a JPEG, PNG or WebP image of at most 300 KB.

#### Scenario: A photo address is refused

- **WHEN** a presentation is saved whose photo is an `https:` address, an SVG, or a `data:` image
  larger than 300 KB
- **THEN** the request is refused and the stored presentation is unchanged

#### Scenario: The photo identifies nobody's location

- **WHEN** the candidate adds a photo taken on a phone that recorded where it was taken
- **THEN** the stored image carries no metadata from the original file
