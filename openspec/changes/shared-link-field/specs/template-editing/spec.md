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

#### Scenario: An entry's outline does not draw over what is beside it

- **WHEN** a collection's items sit inside a line of the document
- **THEN** the outline marking each item stays clear of the text on either side of it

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

Adding and removing SHALL belong to the **collection**, not to the link. A link renders one link:
the field and the popover behind it, and no control for making another. The collection offers one
way to add — its empty state, and thereafter the entry's own toolbar, which is where every other
collection in the document puts add, remove and reorder — so a candidate learns the affordance
once. A per-item add beside every link is a second, differently-shaped answer to a question the
document has already answered.

The address SHALL be edited **on the field**, in a popover offering the text and the address
together, rather than by reading one out of a panel while looking at the other on the page. The
popover SHALL edit the link entry itself, not a text format: an entry IS the address for that
field, and a format that disagreed with it would be two answers to one question.

The link's text on the page SHALL be a field the candidate can see and **not one they type into**:
it renders in the document's own typography and shows the collection's guidance while the link is
blank, exactly as every other field does, and pressing it opens the popover. A link is one thing
with two parts and only one of them is on the page, so typing in place would let a candidate write
a label with no way to see or reach what it points at — and it made one press mean two things,
placing a caret in the text and opening a panel over it at the same time.

The popover SHALL open by itself only for a link the candidate has **just added**, and never
because a link is empty. Opening is a response to an act; emptiness is a property of the document,
true of every blank link at every render, so a résumé carrying several of them drew a panel for
each one stacked over the page.

The popover's fields SHALL hold a **draft**: nothing reaches the document until the candidate
confirms it, and dismissing the popover SHALL leave the link exactly as it was. Half a typed
address is not an address, and a link is a decision rather than the by-product of a keystroke.

An addition the candidate never typed into SHALL NOT survive being reopened. An overlay records
what the candidate decided, and an entry with nothing in it records none: it draws no item in the
preview or the exported file, and one press produces an identical one. Persisting it means a
control that appears not to work leaves an invisible entry behind on every press.

Adding a link SHALL produce a link the candidate can then fill in. A control that writes an
addition nothing will draw is a control that does nothing, and an addition is refused silently
wherever it does not fit the collection's own item schema — so what a collection MINTS its own
schema SHALL accept.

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
- **THEN** the text and the address are offered together, and confirming updates the link entry

#### Scenario: The link's text is not typed into on the page

- **WHEN** a candidate presses a link in the document
- **THEN** the popover opens and no caret is placed in the text

#### Scenario: A blank link says what belongs in it

- **WHEN** a link has neither text nor address
- **THEN** the field shows the collection's guidance, drawn rather than written into the résumé

#### Scenario: Nothing is written until the link is confirmed

- **WHEN** a candidate types into the popover and dismisses it without confirming
- **THEN** the link in the document is unchanged

#### Scenario: Adding a link produces one

- **WHEN** a candidate presses the control that adds a link
- **THEN** a link field appears in the document, with its two fields open to be filled in

#### Scenario: A link nobody just added stays shut

- **WHEN** a résumé containing blank links is opened for editing
- **THEN** no popover opens by itself, however many of them there are

#### Scenario: An empty addition does not outlive the session that made it

- **WHEN** a résumé carrying additions with nothing in them is opened for editing
- **THEN** they are not drawn, and are gone from the stored overlay after the next save

#### Scenario: One way to add, wherever the links are

- **WHEN** a candidate looks at a résumé's links in any template
- **THEN** the collection offers a single add control, and no link carries one of its own

#### Scenario: Opening the popover moves nothing

- **WHEN** a link's popover is open
- **THEN** the position of every element in the document is unchanged

#### Scenario: A link is followable in the export

- **WHEN** a résumé with an addressed link is exported
- **THEN** the link is a followable address in the file
