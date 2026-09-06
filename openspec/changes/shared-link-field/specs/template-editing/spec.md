## MODIFIED Requirements

### Requirement: Selecting a field reveals editing without moving the document

Editable text SHALL render as plain document text when it is not selected, and SHALL become
editable in place when the candidate selects it.

Becoming editable SHALL NOT change the field's box: the same font, size, line height, spacing and
width apply in both states, so the on-screen document is the same document before and after a
click. Editing controls SHALL be placed outside the document's own flow.

Text that wraps in the document SHALL remain able to wrap while it is being edited.

**No editing control SHALL occupy the document's flow.** Every element the editor adds around a
field — an overlay, a spacing handle, a popover, an add or remove affordance — SHALL take no width
and no height in the layout and SHALL be withheld from print, so that the DOM the editor lays out
and the DOM the preview and the export lay out differ only by elements that take no space. A
control placed in the flow is a control that moves the document, and the same résumé then sits
differently on screen than in the file it produces.

#### Scenario: Selection does not shift the layout

- **WHEN** a candidate selects a field
- **THEN** the position and height of every other element in the document are unchanged

#### Scenario: A long bullet stays wrapped while edited

- **WHEN** a candidate edits a bullet whose text wraps to more than one line
- **THEN** the editing field wraps to the same number of lines rather than truncating to one

#### Scenario: Unselected text is ordinary document text

- **WHEN** no field is selected
- **THEN** the document renders as semantic text with no input chrome

#### Scenario: The editor's layout is the document's layout

- **WHEN** the same résumé is rendered for editing and for reading
- **THEN** the two differ only by elements that occupy no space in the layout

#### Scenario: An add control does not lengthen the line it sits in

- **WHEN** a candidate is offered a control to add to a collection that renders inline within a
  line of the document
- **THEN** that line is the same length and wraps the same way as it does without the control

## ADDED Requirements

### Requirement: A link is one field, shared by every template

A résumé's links SHALL be edited through **one shared field**, used by every template, so that what
a link is does not depend on which template is rendering it. A link SHALL carry the text the
document shows and the address it points at, and the document SHALL show the text — falling back to
the address only when there is no text, so nothing renders blank.

Every template SHALL let a candidate **add and remove** links, including a résumé that arrived with
none. A template that renders no control for links leaves the candidate nothing to press, and the
links a writer did not produce are unreachable for the life of that document.

The address SHALL be edited **on the field**, in a popover offering the text and the address
together, rather than by reading one out of a panel while looking at the other on the page. The
popover SHALL edit the link entry itself, not a text format: an entry IS the address for that
field, and a format that disagreed with it would be two answers to one question.

Editing a link SHALL NOT move the document — the popover and the add and remove controls are
editing chrome and are bound by the flow rule above.

A link SHALL remain a followable address in the exported file.

#### Scenario: Every template can gain a link

- **WHEN** a candidate opens a résumé with no links in any template
- **THEN** a control to add one is offered, and adding it produces an editable link

#### Scenario: A link keeps its text across templates

- **WHEN** a résumé whose links have text is rendered in each template
- **THEN** each shows the text rather than the address

#### Scenario: A link with no text shows its address

- **WHEN** a link has an address and no text
- **THEN** the document shows the address rather than an empty field

#### Scenario: The address is edited beside the text

- **WHEN** a candidate opens a link's popover
- **THEN** the text and the address are offered together, and changing either updates the link entry

#### Scenario: Opening the popover moves nothing

- **WHEN** a link's popover is open
- **THEN** the position of every element in the document is unchanged

#### Scenario: A link is followable in the export

- **WHEN** a résumé with an addressed link is exported
- **THEN** the link is a followable address in the file
