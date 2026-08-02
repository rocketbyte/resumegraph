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

The designer SHALL present its formatting controls as a toolbar above the document, grouped so
that document-wide controls are distinguishable from those acting on the selected field.

The controls acting on a field SHALL be **disabled with no field selected**, and SHALL reflect the
selected field's current formatting so that the candidate can see what is applied rather than
having to infer it.

Changing formatting SHALL mark the document unsaved by the same rule text edits do.

#### Scenario: Field controls are inert with nothing selected

- **WHEN** no field is selected
- **THEN** the emphasis, ink and alignment controls are disabled

#### Scenario: The toolbar shows the selected field's state

- **WHEN** a candidate selects a field that is emphasised and centred
- **THEN** the emphasis and centre controls are shown as active

#### Scenario: Formatting is unsaved work like any other

- **WHEN** a candidate changes formatting
- **THEN** the document reports unsaved changes, and saving stores the formatting

### Requirement: The editing surface is the Editor

The surface where a candidate edits a résumé SHALL be named the **Editor**, in its heading, in the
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

The editor SHALL present the document as the first substantial thing on the screen. It SHALL NOT
stack a page title, a duplicated navigation link, a separate save bar and an instructional line
above the document when the surrounding shell already provides the way back.

Guidance about how to edit SHALL be present but subordinate to the document and its controls.

#### Scenario: The document is not buried under chrome

- **WHEN** the editor opens
- **THEN** there is at most one band of controls above the document, and no duplicated
  back-navigation

### Requirement: Saving and exporting sit together at the end of the action bar

The editor SHALL present **one** action bar carrying the formatting controls, and SHALL place
**save** and **export** together at its end.

Both actions SHALL be presented as **icon controls**, so that a row of controls is not broken by a
row of prose. Their purpose SHALL remain available as an accessible name and a tooltip.

Save state SHALL be carried by the **save control itself** — whether it is actionable, its tone, and
its accessible name — rather than by a separate status line, and SHALL still distinguish unsaved
changes, saving, saved, and failure. The state SHALL also be announced to assistive technology, so
that it is never a purely visual signal.

#### Scenario: One bar carries formatting and actions

- **WHEN** the editor is open
- **THEN** the formatting controls, the save action and the export action are in the same bar, with
  save and export at its end

#### Scenario: The actions are icons, not prose

- **WHEN** the action bar is rendered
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

The chooser SHALL be **compact**: the cards SHALL be laid out several to a row rather than stacked
at document scale, so that the description and the guarantees below them remain reachable without
scrolling past the chooser.

Two templates SHALL NOT be depicted by the same miniature. A card's miniature SHALL depict the
template that card selects, so that templates are distinguishable without reading their names.

Beneath the chooser the editor SHALL describe the **selected** template, and SHALL state that
template's **page size** there. The page size SHALL NOT be repeated on every card.

The ATS guarantees SHALL be presented **last**, below the description, as a **disclosure that is
closed by default**. The disclosure SHALL be labelled with what it contains, and opening it SHALL
present the selected template's guarantees in full.

The chooser SHALL render the offered templates from the served list, in the order given, and SHALL
remain a list when only one template is offered.

The default template SHALL be selected for a résumé that has never had one stored.

#### Scenario: The chooser shows what is offered, in order

- **WHEN** the editor opens
- **THEN** the chooser shows one card per offered template, in the served order

#### Scenario: The selected template is unmistakable

- **WHEN** a template is selected
- **THEN** its card is marked as selected and the description below the chooser is that template's

#### Scenario: Each card depicts the template it selects

- **WHEN** two templates are offered
- **THEN** each card carries a miniature of its own template's layout, and the two miniatures differ

#### Scenario: The chooser does not crowd out what follows it

- **WHEN** the offered templates are shown
- **THEN** the cards are laid out several to a row, and the description and the guarantees follow
  the chooser on the same screen

#### Scenario: The page size is stated once, with the selected template

- **WHEN** the rail is read
- **THEN** the selected template's page size appears with its description, and no card repeats it

#### Scenario: Reassurance comes last, and on demand

- **WHEN** the rail is read from top to bottom
- **THEN** the chooser comes first, the selected template's description next, and the ATS
  guarantees last, closed until they are asked for

#### Scenario: The guarantees are still readable in full

- **WHEN** the guarantees disclosure is opened
- **THEN** it lists every ATS guarantee the selected template states

#### Scenario: A new resume starts on the default template

- **WHEN** a résumé that has never been edited is opened in the editor
- **THEN** the catalog's default template is selected
