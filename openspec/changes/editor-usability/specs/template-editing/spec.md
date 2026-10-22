## ADDED Requirements

### Requirement: The document shows that it can be edited

An editable field SHALL indicate that it is editable when the candidate points at it, before any
click, through a hover treatment and a text cursor.

The indication SHALL NOT change the document's layout: no element's position, size, or line breaking
SHALL differ between the hovered and unhovered state, and pagination SHALL NOT be affected.

The indication SHALL NOT appear in print or in any export.

Discoverability SHALL NOT depend on instructional text. The editor MAY carry a brief hint, but a
candidate who does not read it SHALL still be able to tell the document is editable.

#### Scenario: Pointing at a field shows it is editable

- **WHEN** a candidate points at an editable field
- **THEN** the field indicates it can be edited, and shows a text cursor

#### Scenario: The indication does not move the document

- **WHEN** a field is hovered
- **THEN** the position and size of every element in the document are unchanged, and the document's
  pagination is unchanged

#### Scenario: No affordance is printed

- **WHEN** the document is printed or exported
- **THEN** no hover treatment, focus ring, editing control, or other chrome appears in the output

### Requirement: Work is saved without the candidate having to act

Edits SHALL be saved automatically: shortly after the candidate stops changing the document, and
when they leave the field, hide the tab, or navigate away.

A save SHALL be made only when the document differs from what was last saved.

The editor SHALL state the saving state in plain language — that it is saving, that it is saved, or
that saving failed. A failure SHALL persist until it is resolved and SHALL offer a retry, rather
than disappearing on its own.

An explicit save action SHALL remain available.

Automatic saving SHALL NOT consume a run allowance or a credit, and SHALL NOT make a model call.

#### Scenario: Edits save without a click

- **WHEN** a candidate edits a field and stops typing
- **THEN** the document is saved without any further action

#### Scenario: Leaving the document saves it

- **WHEN** a candidate edits a field and then navigates away or hides the tab
- **THEN** the change is saved

#### Scenario: An unchanged document is not saved

- **WHEN** the document has not changed since the last save
- **THEN** no save request is made

#### Scenario: A failed save is visible and recoverable

- **WHEN** a save fails
- **THEN** the failure is stated, remains visible, offers a retry, and the candidate's edits are
  still in the document

#### Scenario: Saving costs nothing

- **WHEN** a document is saved automatically
- **THEN** no allowance or credit is consumed and no model call is made

### Requirement: Every change can be undone

The candidate SHALL be able to undo and redo their changes to the document, through the
platform's standard shortcuts and through a visible control.

Undo SHALL cover every change the editor can make: text, adding and removing a bullet, per-field
formatting, the document's style, the chosen template, and the document's composition where one
exists.

A continuous run of typing in one field SHALL undo as **one step**, not one step per character.

The undo history SHALL be bounded, SHALL NOT grow without limit during a long session, and SHALL
NOT be persisted or transmitted.

Undoing SHALL restore the document to exactly its previous state, including which field was
selected where that is meaningful.

#### Scenario: A destructive action can be taken back

- **WHEN** a candidate removes a bullet and undoes
- **THEN** the bullet returns with its text

#### Scenario: Typing undoes in meaningful steps

- **WHEN** a candidate types a sentence into one field and undoes once
- **THEN** the whole run of typing is reversed, not one character

#### Scenario: Undo covers more than text

- **WHEN** a candidate changes the template, or a field's formatting, and undoes
- **THEN** the change is reversed

#### Scenario: The history is bounded

- **WHEN** a candidate makes several hundred changes in one session
- **THEN** the undo history remains bounded and nothing accumulates without limit

### Requirement: The document can be edited from the keyboard

A candidate SHALL be able to move between editable fields with the keyboard, in the document's own
reading order, and SHALL be able to leave a field without using the mouse.

Within a bullet list, pressing Enter at the end of a bullet SHALL create the next bullet and place
the cursor in it, and removing an emptied bullet from the keyboard SHALL move the cursor to the
previous one. Removing the last remaining bullet SHALL be refused with the same explanation the
mouse control gives.

Keyboard handling SHALL NOT interfere with text composition: while a candidate is composing
characters through an input method, composition keys SHALL behave as the input method requires and
SHALL NOT be treated as editing commands.

The existing mouse controls SHALL remain.

#### Scenario: Fields are reachable by keyboard in reading order

- **WHEN** a candidate moves forward through the document with the keyboard
- **THEN** focus moves to each editable field in the order it is read

#### Scenario: Enter continues a list

- **WHEN** a candidate presses Enter at the end of a bullet
- **THEN** a new bullet is created below it and receives the cursor

#### Scenario: The last bullet is still protected

- **WHEN** a candidate tries to remove the only bullet in an entry from the keyboard
- **THEN** it is refused and the reason is given

#### Scenario: Composing text is not intercepted

- **WHEN** a candidate is composing characters with an input method
- **THEN** the composition behaves normally and no editing command is triggered

### Requirement: Seeing more of the page never changes the page

The editor SHALL let the candidate change how much of the document is visible, independently of the
document itself. By default the page SHALL be fitted to the space available.

Changing the view SHALL NOT alter the resume: no stored value, no line breaking, no pagination, and
no exported output SHALL differ because of it. The view setting SHALL NOT be stored with the
document.

The control that changes the **document's** text size SHALL be distinguishable from the control that
changes the **view**, and each SHALL state which it affects.

#### Scenario: The page fits by default

- **WHEN** the editor opens in a space narrower than the page
- **THEN** the page is fitted to the available space and no part of it is clipped

#### Scenario: Zooming changes nothing about the document

- **WHEN** a candidate changes the view zoom
- **THEN** the stored document, its line breaking, its pagination, and its export are unchanged

#### Scenario: The two size controls are distinguishable

- **WHEN** the editor's controls are read
- **THEN** the control affecting the document's text size and the control affecting the view are
  separately labelled with what each changes
