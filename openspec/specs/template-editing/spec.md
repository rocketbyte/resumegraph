# template-editing Specification

## Purpose

TBD - created by archiving change resume-template-editor. Update Purpose after archive.

## Requirements

### Requirement: An edit is stored as a domain overlay, never as an editor tree

The persisted result of editing SHALL be a **presentation**: a template identifier plus a **list of
edits**, each naming a path into the structured resume and carrying the whole replacement value at
that path. A path SHALL appear at most once, since two replacements of one field is an ambiguity
rather than an ordering question.

The overlay SHALL be a list rather than a keyed map, so that a store which merges documents cannot
resurrect an edit the candidate removed.

The presentation SHALL be defined and validated in the framework-free domain layer. The editor
library's serialized node tree SHALL NOT be persisted, transmitted to the API, or stored, so that
no stored document depends on a front-end library's component names or internal format.

An edit SHALL be recorded only where the value differs from the resume the writer produced; a
field the candidate did not change SHALL be absent from the overlay.

#### Scenario: Only changed fields are stored

- **WHEN** a candidate edits one bullet list and saves
- **THEN** the stored presentation holds exactly one edit, naming that bullet list's path

#### Scenario: Reverting a field removes its edit

- **WHEN** a candidate edits a field, saves, restores the writer's original wording, and saves again
- **THEN** the stored presentation no longer holds an edit for that field

#### Scenario: One field cannot be edited twice in one presentation

- **WHEN** a presentation names the same path in two edits
- **THEN** it is rejected

#### Scenario: An unchanged document stores no edits

- **WHEN** a candidate opens the designer and saves without typing
- **THEN** the stored presentation holds a template identifier and no edits

#### Scenario: The stored shape names no component

- **WHEN** a stored presentation is inspected
- **THEN** it contains only a template identifier, resume field paths, and their values — no
  component name, node identifier, or editor-internal key

### Requirement: The overlay is template-independent

A stored presentation SHALL remain valid and SHALL apply unchanged when the template identifier
changes, because its paths name the resume's own fields rather than any template's structure.

Changing a template SHALL preserve every edit already made.

#### Scenario: Edits survive a template change

- **WHEN** a candidate edits text, switches to a different template, and saves
- **THEN** every edit is still present and applies in the new template

### Requirement: Applying an overlay is pure, validated, and non-destructive

The domain layer SHALL provide a pure function that applies a presentation's edits to a resume
object and yields a new resume object. It SHALL make no I/O and no model call.

The result SHALL be validated against the resume schema; edits that would produce an invalid
resume SHALL be refused rather than stored.

The value at a path SHALL be **replaced whole**, not merged, so that a list the candidate
shortened is shortened and a list they lengthened is lengthened.

A path that cannot be resolved against the resume — an unknown field, an index beyond the array's
length, a container that does not exist — SHALL be **skipped**, leaving the rest of the overlay
applied, so that a resume can always be opened even after the schema it was written against has
moved on.

Paths that would traverse an object's prototype SHALL be rejected.

The writer's original resume object SHALL NOT be modified by applying an overlay.

#### Scenario: A replaced list is replaced, not merged

- **WHEN** an overlay replaces a four-bullet list with a two-bullet list
- **THEN** the applied resume has exactly two bullets at that path

#### Scenario: An unresolvable path is skipped

- **WHEN** an overlay names a field that no longer exists alongside a field that does
- **THEN** the existing field's edit is applied and the unresolvable one is ignored, without error

#### Scenario: A prototype-traversing path is rejected

- **WHEN** an overlay path contains a prototype-reaching segment
- **THEN** it is rejected and no property outside the resume object is written

#### Scenario: An edit that breaks the schema is refused

- **WHEN** an edit would empty a field the resume schema requires
- **THEN** the presentation is refused and nothing is stored

#### Scenario: The model's output is left intact

- **WHEN** an overlay is applied
- **THEN** the run's tailored result still holds exactly the resume object the writer produced

### Requirement: The design is unreachable from the editor

Every node in an editable template tree SHALL refuse to be dragged, dropped into, moved into, or
moved out of.

Beyond that refusal, an editable node SHALL expose **no presentational surface at all**: it SHALL
NOT accept a style, class, colour, size, spacing, or layout property, and SHALL NOT be a drop
target. All typography, spacing, and page geometry SHALL come from the template.

The editor SHALL present no component palette, no layout controls, no style controls, and no
means of reordering, adding, or removing a section.

#### Scenario: Every node refuses movement

- **WHEN** the registered editable nodes are inspected
- **THEN** each one declares that it cannot be dragged, cannot be dropped into, cannot be moved
  in, and cannot be moved out

#### Scenario: No node accepts a presentational property

- **WHEN** the registered editable nodes' accepted properties are inspected
- **THEN** none of them accepts a style, class name, colour, dimension, or layout property

#### Scenario: There is no drop target

- **WHEN** the editable template tree is inspected
- **THEN** no node in it is a container that accepts dropped components

#### Scenario: A candidate cannot reorder sections

- **WHEN** the designer is open
- **THEN** it offers no control that moves, adds, or removes a section

### Requirement: Selecting a field reveals editing without moving the document

Editable text SHALL render as plain document text when it is not selected, and SHALL become
editable in place when the candidate selects it.

Becoming editable SHALL NOT change the field's box: the same font, size, line height, spacing and
width apply in both states, so the on-screen document is the same document before and after a
click. Editing controls SHALL be placed outside the document's own flow.

Text that wraps in the document SHALL remain able to wrap while it is being edited.

#### Scenario: Selection does not shift the layout

- **WHEN** a candidate selects a field
- **THEN** the position and height of every other element in the document are unchanged

#### Scenario: A long bullet stays wrapped while edited

- **WHEN** a candidate edits a bullet whose text wraps to more than one line
- **THEN** the editing field wraps to the same number of lines rather than truncating to one

#### Scenario: Unselected text is ordinary document text

- **WHEN** no field is selected
- **THEN** the document renders as semantic text with no input chrome

### Requirement: Bullets are the one list whose length the candidate controls

Within an experience entry, the candidate SHALL be able to add a bullet and remove a bullet.

Removing the **last remaining** bullet SHALL be refused, and the refusal SHALL be visible and
explained rather than silent, so that an entry can never render with no bullets.

The candidate SHALL NOT be able to add or remove a job, a school, a skill group, or a section:
those are claims about their history, which the product grounds through the interview rather than
through free typing.

#### Scenario: A bullet can be added and removed

- **WHEN** a candidate adds a bullet to an entry that has three
- **THEN** the entry has four, and removing one returns it to three

#### Scenario: The last bullet cannot be removed

- **WHEN** an entry has exactly one bullet
- **THEN** the remove control is present but disabled, and states why

#### Scenario: Structural additions are not offered

- **WHEN** the designer is open
- **THEN** it offers no control that adds a job, a school, or a skill group

### Requirement: The candidate is told when work is unsaved

Saving SHALL be an explicit action. The designer SHALL indicate whether the document has unsaved
changes, whether a save is in progress, and whether the last save succeeded or failed.

Leaving the designer with unsaved changes SHALL warn before the work is lost.

Switching template with unsaved changes SHALL carry those changes into the new template rather
than discarding them.

#### Scenario: A failed save is reported, not swallowed

- **WHEN** saving fails
- **THEN** the designer says so and the document still holds the candidate's edits

#### Scenario: Leaving with unsaved edits warns first

- **WHEN** a candidate navigates away with unsaved changes
- **THEN** they are warned before the changes are lost

#### Scenario: Switching template keeps unsaved typing

- **WHEN** a candidate types, then switches template without saving
- **THEN** the typing is present in the new template

### Requirement: Editing makes no model call

The designer SHALL NOT call any language model. It SHALL offer no rewriting, suggestion, or
generation affordance, so that editing a resume has no per-interaction token cost and introduces
no text the product cannot ground.

#### Scenario: No model is called while editing or saving

- **WHEN** a candidate edits a resume and saves it
- **THEN** no model call is made

### Requirement: The document carries a bounded style of its own

The domain SHALL define a **document style** — typeface, size scale, and ink — chosen from curated
sets defined as data in the framework-free layer.

The typeface SHALL be one of a vetted set whose every member satisfies the template's stated ATS
guarantees. The ink SHALL be one of a named palette. The scale SHALL be a **multiplier** on the
template's own type scale, bounded to a stated range, so that the size relationships the template
defines are preserved and a body size can never exceed a heading size.

There SHALL be no free-form colour input, no font upload, and no free numeric size, so that no
reachable combination contradicts the ATS guarantees the template advertises.

A resume with no stored style SHALL render in the template's own defaults.

#### Scenario: Every offered typeface is ATS-safe

- **WHEN** the typeface set is read
- **THEN** every entry maps to a commonly-available system stack, and none requires a downloaded
  font

#### Scenario: The scale preserves the template's proportions

- **WHEN** the scale is changed
- **THEN** every size in the document changes by the same factor, and their relative order is
  unchanged

#### Scenario: A scale outside the bounds is refused

- **WHEN** a style names a scale below the minimum or above the maximum
- **THEN** it is rejected and nothing is stored

#### Scenario: An unknown typeface or ink is refused

- **WHEN** a style names a typeface or ink that is not in the catalog
- **THEN** it is rejected and nothing is stored

#### Scenario: An undesigned resume uses the template's defaults

- **WHEN** a resume has no stored style
- **THEN** it renders exactly as the template defines, with no placeholder styling

### Requirement: A field can be emphasised, coloured, and aligned

The candidate SHALL be able to apply **emphasis, ink, and alignment to a selected field as a
whole**. Formatting SHALL NOT apply to a selection of words within a field, so that the stored
resume remains exactly the strings it holds today and every reader of that text — plain-text
copy-out, export, and ATS extraction — continues to read it unchanged.

A field's formatting SHALL be addressed by the same resume field path its text edits use, so that
formatting is template-independent and survives a template change.

Formatting SHALL be stored only where it differs from the template's own presentation; clearing a
field's formatting SHALL remove it rather than store an empty record.

The stored formatting SHALL be a list rather than a keyed map, so that a store which merges
documents cannot resurrect formatting the candidate cleared.

#### Scenario: Emphasis applies to the whole field

- **WHEN** a candidate selects a bullet and applies emphasis
- **THEN** the entire bullet is emphasised and no other field changes

#### Scenario: Formatting never enters the resume text

- **WHEN** a formatted resume's text is copied out
- **THEN** the text is identical to the same resume unformatted

#### Scenario: Formatting survives a template change

- **WHEN** a candidate formats a field and then switches template
- **THEN** the formatting is still applied to that field

#### Scenario: Clearing formatting removes it

- **WHEN** a candidate applies emphasis to a field and then removes it
- **THEN** the stored presentation holds no formatting record for that field

#### Scenario: An untouched document stores no formatting

- **WHEN** a candidate opens the designer and saves without formatting anything
- **THEN** the stored presentation holds no formatting records

### Requirement: The formatting controls report what is selected

The designer SHALL present its formatting controls in the **rail beside the document**, rather than
in a bar above it.

A control acting on the **whole document** and a control acting on the **selected line** SHALL NOT
be presented in the same group. Each SHALL sit under a heading naming the scope it applies to, so
that two controls drawn alike cannot be confused for one another.

The controls acting on a field SHALL be presented **when a field is selected**, in the tab the
selection brings forward. With no field selected, their group SHALL still be present and named, and
SHALL carry — in place of the controls — the instruction that reveals them, so that a candidate
learns the controls exist before knowing how to reach them.

The controls acting on a field SHALL reflect the selected field's current formatting so that the
candidate can see what is applied rather than having to infer it.

The controls acting on the selected field SHALL be **reachable without scrolling** the rail, so
that selecting a line never requires hunting for the controls that act on it.

Revealing them SHALL NOT move the document.

Changing formatting SHALL mark the document unsaved by the same rule text edits do.

#### Scenario: Field controls are absent, and explained, with nothing selected

- **WHEN** no field is selected
- **THEN** the group for the selected line is present and named, carries no emphasis, ink or
  alignment control, and states how to reveal them

#### Scenario: Field controls appear with the selection

- **WHEN** a candidate selects a field
- **THEN** the emphasis, ink and alignment controls are presented, without scrolling the rail and
  without moving the document

#### Scenario: The controls show the selected field's state

- **WHEN** a candidate selects a field that is emphasised and centred
- **THEN** the emphasis and centre controls are shown as active

#### Scenario: Document and line controls are never in one group

- **WHEN** a candidate has a line selected and both the document's and the line's colour controls
  are shown
- **THEN** they are in different groups, each under a heading naming its scope

#### Scenario: Formatting is unsaved work like any other

- **WHEN** a candidate changes formatting
- **THEN** the document reports unsaved changes, and saving stores the formatting

### Requirement: The editing surface is the Editor

The surface where a candidate edits a resume SHALL be named the **Editor**, in its heading, in the
controls that lead to it, and in its address.

The address it previously occupied SHALL continue to resolve, redirecting to the new one, so that a
link already shared or bookmarked does not break.

#### Scenario: The editor is named consistently

- **WHEN** the editing surface is open
- **THEN** its heading and its address both identify it as the editor

#### Scenario: The previous address still resolves

- **WHEN** the previous address is opened
- **THEN** the editor opens at its new address

### Requirement: The editor shows the document before its chrome

The editor SHALL present the document as the **first substantial thing on the screen**. Above it
there SHALL be **no** band of controls, no page title, no duplicated back-navigation, and no
instructional line: the surrounding shell already provides the way back, and now carries the
screen's own actions too.

Guidance about how to edit SHALL be present but subordinate to the document and its controls.

#### Scenario: The document is not buried under chrome

- **WHEN** the editor opens
- **THEN** no band of controls sits above the document, and there is no page title, duplicated
  back-navigation, or instructional line

### Requirement: Saving and exporting sit together at the end of the action bar

The editor SHALL NOT draw an action bar of its own. **Save** and **export** SHALL be presented
together in the **surrounding shell's own bar**, so that nothing stands between the editor's
controls and the document they act on.

Both actions SHALL be presented as **icon controls**, so that a row of controls is not broken by a
row of prose. Their purpose SHALL remain available as an accessible name and a tooltip.

Save state SHALL be carried by the **save control itself** — whether it is actionable, its tone, and
its accessible name — rather than by a separate status line, and SHALL still distinguish unsaved
changes, saving, saved, and failure. The state SHALL also be announced to assistive technology, so
that it is never a purely visual signal.

#### Scenario: The two actions stay together, outside the editor's chrome

- **WHEN** the editor is open
- **THEN** save and export are adjacent in the shell's bar, and the editor draws no bar of its own

#### Scenario: The actions are icons, not prose

- **WHEN** the actions are rendered
- **THEN** save and export are icon controls carrying no visible text label, and each has an
  accessible name describing what it does

#### Scenario: Save state remains legible

- **WHEN** the document has unsaved changes, is saving, has saved, or has failed to save
- **THEN** the save control distinguishes those cases through whether it is actionable, its tone and
  its accessible name

#### Scenario: Save state is not a purely visual signal

- **WHEN** the save state changes
- **THEN** the new state is announced to assistive technology

### Requirement: Export offers the formats the product can produce, and names the one it cannot

The export control SHALL offer the formats the product actually produces: a **page-accurate PDF**
and the **ATS-safe plain text**.

A format the product does not yet produce SHALL be listed and shown as unavailable rather than
omitted, so that a candidate who needs it learns so immediately instead of searching for it.

Export SHALL remain gated by the export entitlement; choosing a template and editing SHALL remain
ungated.

#### Scenario: The offered formats are the ones that work

- **WHEN** the export control is opened
- **THEN** it offers a PDF and a plain-text export, and both produce the document

#### Scenario: An unavailable format says so

- **WHEN** the export control is opened
- **THEN** a format the product cannot yet produce is listed and marked unavailable, and cannot be
  chosen

#### Scenario: Export stays entitled, editing stays free

- **WHEN** an account without the export entitlement opens the editor
- **THEN** it can choose a template and edit, and the export control tells it what unlocks export

### Requirement: The rail chooses a template, then explains it, then reassures

The editor SHALL present the templates as a **chooser** — one card per offered template, showing
its name and a **miniature of that template's own layout**, with the selected one unmistakably
marked and an emphasised template distinguishable.

Every offered template SHALL be present in the chooser at once, without scrolling past part of it.

Each card SHALL carry a **badge stating that template's column structure**, so the templates are
told apart by the property a screening system reads differently rather than by name alone. The
badge SHALL be drawn from the catalog's structured column count, never from its guarantee text.

Two templates SHALL NOT be depicted by the same miniature. A card's miniature SHALL depict the
template that card selects, so that templates are distinguishable without reading their names.

The editor SHALL describe the **selected** template, and SHALL state that template's **page size**
there. The page size SHALL NOT be repeated on every card.

The ATS guarantees SHALL be reachable from the **badge**, which SHALL be an operable control naming
what it opens, and opening it SHALL present that template's guarantees in full. They SHALL NOT
occupy the rail until they are asked for.

The chooser SHALL render the offered templates from the served list, in the order given, and SHALL
remain a list when only one template is offered.

The default template SHALL be selected for a resume that has never had one stored.

#### Scenario: The chooser shows what is offered, in order

- **WHEN** the editor opens
- **THEN** the chooser shows one card per offered template, in the served order

#### Scenario: The selected template is unmistakable

- **WHEN** a template is selected
- **THEN** its card is marked as selected and the description shown is that template's

#### Scenario: Each card depicts the template it selects

- **WHEN** two templates are offered
- **THEN** each card carries a miniature of its own template's layout, and the two miniatures differ

#### Scenario: Each card states its column structure

- **WHEN** the chooser is shown
- **THEN** every card carries a badge stating how many columns that template is, matching the
  catalog's structured column count

#### Scenario: The page size is stated once, with the selected template

- **WHEN** the rail is read
- **THEN** the selected template's page size appears with its description, and no card repeats it

#### Scenario: Reassurance is asked for, not scrolled past

- **WHEN** the templates tab is shown
- **THEN** the guarantees are not occupying it, and the badge that opens them is present on the
  template

#### Scenario: The guarantees are still readable in full

- **WHEN** the badge is operated
- **THEN** every ATS guarantee that template states is presented

#### Scenario: A new resume starts on the default template

- **WHEN** a resume that has never been edited is opened in the editor
- **THEN** the catalog's default template is selected

### Requirement: The rail is the document's control column

The editor SHALL present every control that governs the document's appearance in **one column
beside the document**, organised as **tabs**: one carrying the **templates**, one carrying the
document's **design** — its typography and the controls for the selected line.

The active tab SHALL **follow the candidate's selection**:

- selecting an editable part of the document SHALL move the rail to the tab holding the controls
  that act on it;
- choosing to change template SHALL move the rail to the tab holding the templates;
- **deselecting SHALL NOT move it**, because a candidate who selected nothing has asked for
  nothing;
- a tab the candidate opened deliberately SHALL NOT be overridden until the selection changes
  again, so that the tab control is never a control that does not work.

Every tab SHALL be reachable at any time by operating the tab bar, whatever the selection is.

Changing tab SHALL NOT move, resize, or reflow the document.

Guidance about how to edit SHALL be presented **inside the tab it applies to**, rather than as a
separate instructional line above the document.

#### Scenario: The controls are one column of tabs

- **WHEN** the editor opens
- **THEN** the templates and the design controls are in one column beside the document, reachable
  by a tab bar naming both

#### Scenario: Selecting a line brings its controls forward

- **WHEN** a candidate selects an editable part of the document
- **THEN** the rail shows the tab holding the controls that act on it, without the candidate
  operating the tab bar

#### Scenario: Deselecting leaves the rail alone

- **WHEN** a candidate's selection is cleared
- **THEN** the rail stays on the tab it was showing

#### Scenario: A deliberate tab choice is respected

- **WHEN** a candidate with a line selected opens the templates tab
- **THEN** it stays open until the selection changes

#### Scenario: Changing tab does not move the document

- **WHEN** the candidate switches between tabs of differing height
- **THEN** the document does not move, resize, or reflow

#### Scenario: Guidance sits with what it explains

- **WHEN** the editor opens with nothing selected
- **THEN** the instruction for formatting a line appears in the design tab, and no instructional
  line appears above the document

### Requirement: The editor does not move what the candidate is reading

Nothing the editor's chrome does SHALL move, resize, or reflow the document. This SHALL hold when
the rail changes tab, when the selected-line controls appear or disappear, and while the page is
scrolled.

The editor SHALL be **pinned to the viewport**: the surrounding page SHALL NOT scroll, and the
document and the rail SHALL each scroll **within their own pane**.

Scrolling one pane SHALL move only that pane — not the other, and not the page behind them.
Reaching the end of a pane SHALL NOT continue into whatever is behind it.

Each pane SHALL be bounded by the viewport, so that content taller than the screen is **reachable**
by scrolling that pane rather than clipped by it.

The rail SHALL remain in view as the document scrolls, rather than scrolling away from the document
it controls.

Where the layout collapses to a single column, this SHALL NOT apply: two fixed-height scrollers on a
narrow screen are worse than a page that simply scrolls.

Transitions between states of the chrome SHALL be brief. Where a candidate has asked for reduced
motion, they SHALL be instantaneous rather than merely shortened.

#### Scenario: Scrolling does not disturb the document

- **WHEN** the candidate scrolls the editor
- **THEN** the document's content does not reflow or shift position relative to itself, and the
  rail stays in view

#### Scenario: The document scrolls, and nothing else does

- **WHEN** the candidate scrolls the document to its end
- **THEN** the whole of it is reachable, and neither the rail nor the page moves

#### Scenario: The rail scrolls on its own

- **WHEN** the rail holds more than fits and the candidate scrolls it
- **THEN** the whole of it is reachable, and neither the document nor the page moves

#### Scenario: The page itself has nowhere to go

- **WHEN** the editor is open on a wide screen
- **THEN** the surrounding page cannot be scrolled

#### Scenario: Chrome of differing heights does not shove the page

- **WHEN** the rail's tabs or the selected-line controls change the rail's content height
- **THEN** the document's position is unchanged

#### Scenario: Reduced motion is honoured

- **WHEN** the candidate's system asks for reduced motion
- **THEN** the editor's transitions complete instantaneously

### Requirement: The editor points out a date that breaks chronological order

The editor SHALL indicate, **on the date field itself**, when that date disagrees with the
resume's chronological order — not in a separate list the candidate has to go and read.

The indication SHALL explain what was noticed in plain language. The explanation SHALL be available
to a candidate who is not using a pointer, and the MARK itself SHALL be visible without any
interaction at all.

The explanation SHALL NOT be drawn over the document while a field is being typed into: a note
covering the words the candidate is writing is chrome in the way of the work.

#### Scenario: An inverted range is marked where it is

- **WHEN** an entry ends before it starts
- **THEN** the editor marks that entry's date fields and says what it noticed

#### Scenario: An out-of-order entry is marked

- **WHEN** an entry sits above one that started more recently
- **THEN** the editor marks it and says that the most recent comes first

#### Scenario: The mark needs no interaction

- **WHEN** a date disagrees with the order
- **THEN** it is marked without the candidate hovering, focusing or pressing anything

#### Scenario: The explanation does not require a pointer

- **WHEN** a marked field is reached without a pointer
- **THEN** what was noticed is available to the candidate

#### Scenario: The explanation waits while the candidate types

- **WHEN** a field is being typed into
- **THEN** no explanation is drawn over the document, and the mark remains

### Requirement: The editor reports the date without refusing it

The indication SHALL NOT block saving, exporting, or any other action, SHALL NOT change the date,
and SHALL NOT reorder the entries. A candidate whose history genuinely reads that way SHALL be able
to keep it exactly as typed.

#### Scenario: A marked date still saves

- **WHEN** a date is marked and the candidate leaves it as it is
- **THEN** it is stored as typed and the document can still be exported

#### Scenario: Nothing is corrected on the candidate's behalf

- **WHEN** a date is marked
- **THEN** neither the date nor the order of the entries is changed by the product

### Requirement: The marking is editor chrome and never prints

The indication SHALL appear only where the resume is being edited. The read-only preview and the
exported document SHALL be unchanged by it — no marker, no message, and no attribute that a reader
of the exported file could mistake for content.

#### Scenario: The preview is unmarked

- **WHEN** a resume with a disagreeing date is shown read-only
- **THEN** no marking appears

#### Scenario: The export is unchanged

- **WHEN** a resume with a disagreeing date is exported
- **THEN** the output carries no marking and no message

### Requirement: Every template offers the same editing controls

Every registered template SHALL offer the same editing controls. The controls SHALL be provided by
shared components, and a template SHALL decide only where they sit and how they look. In the
editor, every template SHALL:

- draw each named section (summary, skills, experience, education, certifications) with its own
  rail and adjustable space above it;
- render experience and education entries as collection items, which can be added, moved and
  removed, with their own rails;
- let every skill be edited, and offer an add when the section is empty — as containers with their
  own rails where the template prints the group's category, and as a flat list where it does not,
  since a box around something the page does not show matches nothing;
- offer every contact field (email, phone, location) while the document is being authored, filled
  or not;
- add the recorded space to the margins of its sections and entries, so that a gap which is set is
  drawn and one which is not set changes nothing.

A container in a column against the page's right edge SHALL show its rail in the right margin
rather than over another column.

#### Scenario: A section in any template can be spaced

- **WHEN** the candidate points at the Experience section in any template
- **THEN** its rail offers "Space above Experience"
- **AND** dragging that control moves the section down by the space recorded

#### Scenario: An entry's recorded space is drawn

- **WHEN** an experience entry carries a recorded gap in any template
- **THEN** the entry sits lower by exactly that gap, including when it is the first entry under its
  heading

#### Scenario: A document with no recorded space is unchanged

- **WHEN** a document with no recorded space is rendered in any template
- **THEN** every block is at the position it had before this change

#### Scenario: A rail in the right-hand column

- **WHEN** the candidate points at a container in Meridian's sidebar or Cobalt's main column
- **THEN** its rail appears in the page's right margin

#### Scenario: A new template is held to the contract

- **WHEN** a template is added to the registry
- **THEN** the conformance spec checks it for section rails, collection skills groups, contact
  fields and margins that carry the space, and fails if any is missing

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

### Requirement: The editor's page is free of watermarks

The editor SHALL NOT draw a watermark over the page on screen, neither the brand watermark nor the candidate's own. The preview, a shared link, the exported PDF and a print made from the editor SHALL carry every watermark the resume has. Where the candidate sets their own watermark, the editor SHALL say where it appears.

#### Scenario: A free resume in the editor

- **WHEN** an owner opens a resume whose PDF carries the brand watermark in the editor
- **THEN** no watermark is drawn over the page, and the preview and the downloaded PDF still show it

#### Scenario: The candidate's own watermark

- **WHEN** the candidate turns on a "Draft" watermark in the editor
- **THEN** the page stays clean, the controls say the watermark appears in the preview and the download, and it does

#### Scenario: Printing from the editor

- **WHEN** the owner of that free resume prints from the editor, or the PDF download falls back to printing
- **THEN** every printed page carries the brand watermark

### Requirement: Edits follow their entry when a finished resume is rewritten

When the text under a stored presentation is rewritten, every edit, format, ordering and hidden entry SHALL apply to the same role, school, skills group, link or certification it was made on, wherever the new version places it. It SHALL NOT apply to a different entry because that entry took its position.

Moving the edits SHALL make no model call.

#### Scenario: The roles come back in another order

- **WHEN** the candidate edited the bullets of their role at Acme and a rewrite lists Globex before Acme
- **THEN** their bullets are shown under Acme, and Globex shows its own

#### Scenario: A hidden role and a chosen order survive

- **WHEN** the candidate hid one role and reordered the others, and the resume is rewritten
- **THEN** the same role is hidden and the others are in the candidate's order

#### Scenario: A formatted bullet that now reads differently

- **WHEN** the candidate had made one bullet bold and the new version has another sentence in its place
- **THEN** that sentence is not bold

### Requirement: What the candidate wrote survives a rewrite

When a finished resume is rewritten, a field the candidate edited SHALL keep their value, and an entry they edited that the new version does not contain SHALL be kept, as it was shown, as their own addition. Entries and sections they added, and the template, style, spacing, photo and watermark, SHALL be unchanged. Everything they had not touched SHALL take the new version's text.

#### Scenario: An edited summary stands

- **WHEN** the candidate rewrote the summary and the resume is rewritten
- **THEN** the summary is still the candidate's

#### Scenario: An untouched role takes the new text

- **WHEN** the resume is rewritten and the candidate had not edited a role
- **THEN** that role shows the new version's bullets

#### Scenario: An edited entry the new version leaves out

- **WHEN** the candidate edited a skills group and the new version has no group of that name
- **THEN** the group is still on the resume as the candidate's own, without the skills the new version already lists

#### Scenario: An added role stays editable

- **WHEN** the candidate added a role and changed its title, and the new version has a different number of roles
- **THEN** the added role still shows the changed title

### Requirement: A new answer shows in a role the candidate edited

When a finished resume is rewritten from new answers, each bullet the writer wrote from an answer the previous version had not used SHALL be shown in the role it was written for, after the candidate's own bullets when they had edited that role's list. A bullet the list already states SHALL NOT be repeated.

#### Scenario: The answer reaches an edited role

- **WHEN** the candidate had edited their Acme bullets and then answers a follow-up about Terraform at Acme
- **THEN** Acme shows their edited bullets followed by the new Terraform bullet

#### Scenario: The candidate had already written it

- **WHEN** the edited list already states the sentence the writer produced
- **THEN** it is shown once
