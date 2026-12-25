# resume-library Specification

## Purpose

TBD - created by archiving change web-resume-workspace. Update Purpose after archive.

## Requirements

### Requirement: Opening a saved resume shows its review

Selecting an entry in the Resumes section SHALL open that run's review, fetching the full run for
that specific resume only.

#### Scenario: Selecting an entry opens its review

- **WHEN** the user selects a listed resume
- **THEN** the app opens that run's review, fetching that run's full detail

### Requirement: Resumes section offers starting a new tailoring

The Resumes section SHALL provide a clear action to start a new tailoring, and SHALL show a
guiding empty state when the user has no saved resumes yet.

#### Scenario: New tailoring can be started

- **WHEN** the user activates the start-new action
- **THEN** the tailoring workspace opens at the Upload step

#### Scenario: Empty state guides first-time users

- **WHEN** the user has no saved resumes
- **THEN** the section shows a guiding empty state that leads into a first tailoring

### Requirement: A saved resume opens in its template and can be designed

A saved resume SHALL be shown in the template stored for it, or in the catalog's default template
when none has been stored — not in an unnamed generic layout.

The saved-resume page SHALL offer a way into the **designer** for that resume, at an address of
its own, so a candidate can return to a resume and correct it without re-running the tailoring.

The designer's address SHALL identify the run it edits, and MAY carry the template being
previewed, so that a chosen template survives a reload.

A run that has not produced a tailored resume SHALL NOT be openable in the designer; the page
SHALL say what the run's status is instead.

#### Scenario: A saved resume renders in its stored template

- **WHEN** an owner opens a saved resume for which a template was stored
- **THEN** it is rendered in that template

#### Scenario: A resume with no stored template renders in the default

- **WHEN** an owner opens a saved resume that has never been designed
- **THEN** it is rendered in the catalog's default template

#### Scenario: The designer opens from the saved resume

- **WHEN** an owner opens a finished saved resume
- **THEN** a control leads to that resume's designer at its own address

#### Scenario: An unfinished run has nothing to design

- **WHEN** a run has no tailored result
- **THEN** the designer is not offered and the run's status is shown

#### Scenario: Edits are visible when the resume is reopened

- **WHEN** an owner edits and saves a resume, then reopens it later
- **THEN** the document shows the edited text

### Requirement: The library listing stays summary-only

Listing a candidate's resumes SHALL continue to return identifiers, names, roles, dates, status and
scores, and SHALL NOT return resume text, interview answers, or presentation edits. A resume's
full content — edited or not — SHALL be fetched only by its owner, one resume at a time: when they
open it, or when the library draws that resume's card on their screen.

#### Scenario: The list carries no edits

- **WHEN** an owner lists their resumes
- **THEN** no listed item carries edit values or any other resume text

#### Scenario: A name is not telemetry

- **WHEN** a listing or a rename is traced
- **THEN** no span attribute or error report carries the document's name

#### Scenario: A card off screen fetches nothing

- **WHEN** the library lists more resumes than fit on the screen
- **THEN** only the resumes whose cards are on screen are fetched

### Requirement: A saved resume opens in its template and can be edited

A saved resume SHALL be shown in the template stored for it, or in the catalog's default template
when none has been stored.

The saved-resume page SHALL offer a way into the **editor** for that resume, named and addressed
consistently with it, at an address of its own.

The editor's address SHALL identify the run it edits, and MAY carry the template being previewed,
so that a chosen template survives a reload.

A run that has not produced a tailored resume SHALL NOT be openable in the editor; the page SHALL
say what the run's status is instead.

#### Scenario: A saved resume renders in its stored template

- **WHEN** an owner opens a saved resume for which a template was stored
- **THEN** it is rendered in that template

#### Scenario: A resume with no stored template renders in the default

- **WHEN** an owner opens a saved resume that has never been edited
- **THEN** it is rendered in the catalog's default template

#### Scenario: The editor opens from the saved resume

- **WHEN** an owner opens a finished saved resume
- **THEN** a control named for the editor leads to that resume's editor

#### Scenario: An unfinished run has nothing to edit

- **WHEN** a run has no tailored result
- **THEN** the editor is not offered and the run's status is shown

#### Scenario: Edits are visible when the resume is reopened

- **WHEN** an owner edits and saves a resume, then reopens it later
- **THEN** the document shows the edited text

### Requirement: Resumes section lists the user's saved documents

The Resumes section SHALL list the signed-in user's saved documents, most recent first, whether a
document was tailored to a posting or started from a blank page. Each entry SHALL show a title, a
created date, and status, and SHALL show a match-score indicator when the document has one. The
list SHALL be scoped to the caller and SHALL be sourced from summary data that does not include
resume text or interview answers.

An entry's title SHALL be the name the candidate gave the document. Where no name has been given,
the title SHALL be derived: the target role for a document tailored to a posting, and a title
carrying the document's creation date for one started from a blank page. A document SHALL NOT be
titled as tailored, generated, or written for a job when nothing tailored it.

A match-score indicator measures a document against a posting, so an entry for a document started
from a blank page SHALL NOT show one. Where an entry does show one, it SHALL show the
**post-tailoring** score for an entry whose run has finished, and the pre-tailoring score for one
that has not; an entry SHALL make clear which of the two it is showing, so a finished resume and an
in-flight one are not read as the same measurement.

Opening a saved resume SHALL present the same post-tailoring score the list showed for it.

#### Scenario: Saved documents are listed newest first

- **WHEN** a signed-in user with prior runs opens the Resumes section
- **THEN** their documents are listed most recent first with title, date, and status

#### Scenario: Documents of both origins appear in one list

- **WHEN** the user has both a document tailored to a posting and one started from a blank page
- **THEN** both are listed in the same list, ordered together by recency

#### Scenario: An unnamed tailored document is titled by its role

- **WHEN** a listed document has no name and was tailored to a posting
- **THEN** its title is the target role of that posting

#### Scenario: An unnamed from-scratch document is titled by its date

- **WHEN** a listed document has no name and was started from a blank page
- **THEN** its title carries the date the document was created
- **AND** it is not titled as a tailored or generated resume

#### Scenario: The list is summary-only

- **WHEN** the Resumes list renders
- **THEN** it uses summary fields only and does not display resume text or interview answers

#### Scenario: A finished resume shows its tailored score

- **WHEN** a listed entry's run has produced a tailored resume
- **THEN** the entry's match-score indicator shows the post-tailoring score

#### Scenario: An unfinished run shows the original score

- **WHEN** a listed entry's run has not produced a tailored resume
- **THEN** the entry's match-score indicator shows the pre-tailoring score

#### Scenario: A from-scratch document shows no score

- **WHEN** a listed entry was started from a blank page
- **THEN** the entry shows no match-score indicator

#### Scenario: The two are distinguishable

- **WHEN** an entry shows a match-score indicator
- **THEN** it is apparent whether the number measures the original resume or the tailored one

#### Scenario: The saved resume agrees with the list

- **WHEN** the user opens a finished resume from the list
- **THEN** the score shown is the same post-tailoring score the list showed for that entry

### Requirement: A document can be named and renamed by its owner

A candidate SHALL be able to give any of their documents a name, and to change it, from the
document's entry in the library and from the editor. Naming SHALL apply to documents of both
origins. Clearing a name SHALL return the document to its derived title. A name SHALL be rejected
when it exceeds the permitted length or carries control characters, and SHALL NOT consume any
usage allowance.

#### Scenario: Naming a document from the library

- **WHEN** the owner renames a document from its entry in the library
- **THEN** the entry shows the new name without the library being reloaded

#### Scenario: Naming a document from the editor

- **WHEN** the owner changes the document's title while editing it
- **THEN** the new name is stored for that document

#### Scenario: Clearing a name restores the derived title

- **WHEN** the owner clears a document's name
- **THEN** the document is titled by its role or its creation date as an unnamed document is

#### Scenario: Naming costs no allowance

- **WHEN** a document is named or renamed
- **THEN** no usage allowance is consumed and no model is called

### Requirement: The library filters by origin

The Resumes section SHALL offer filtering by origin — everything, tailored to a posting, or started
from a blank page. The filter SHALL default to including everything. The selected filter and any
search term SHALL both be reflected in the URL, so that reloading or sharing the address restores
the same view and setting one does not discard the other. An unrecognised filter value in the URL
SHALL fall back to including everything rather than showing an empty library.

The section SHALL NOT offer a status filter. Every entry states its own status, and a second
control in that row answers a question the library is not browsed by.

#### Scenario: Filtering to documents started from scratch

- **WHEN** the user filters the library by the from-scratch origin
- **THEN** only documents started from a blank page are listed

#### Scenario: A filtered library survives a reload

- **WHEN** the user filters the library and reloads the page
- **THEN** the same filter is still applied

#### Scenario: Filtering keeps the search term

- **WHEN** the user has searched the library and then presses a filter
- **THEN** both the search term and the filter apply

#### Scenario: An unrecognised filter degrades to everything

- **WHEN** the library is opened with a filter value that is not recognised
- **THEN** the full library is listed

### Requirement: Searching the library matches the title a candidate can see

A search term SHALL be matched against each document's displayed title — the name where one is
set, and the derived title where none is — and against the target role of a document tailored to a
posting. A document started from a blank page SHALL be reachable by search.

#### Scenario: Finding a named document

- **WHEN** the user searches for words in a name they gave a document
- **THEN** that document is listed

#### Scenario: A from-scratch document is reachable by search

- **WHEN** the user searches for a term matching the displayed title of a document started from a
  blank page
- **THEN** that document is listed

### Requirement: The saved resume can open the posting it was tailored against

The saved-resume page SHALL offer, among the actions grouped with the document's identity, a
control that opens **the job posting the resume was tailored against**.

The control SHALL be present whenever the run has a posting, **including a run that has not
finished** — a candidate whose interview is still waiting is the one most likely to want to read
it. It SHALL be **absent**, not disabled, for a document started from a blank page, which has no
posting.

The control SHALL be identified by an icon with an accessible name rather than by a written label,
so that it costs the header no room that the document's own actions need. The page's **primary**
action SHALL keep its label.

The posting SHALL open **over** the resume rather than replacing it, so that closing it returns the
candidate to the document exactly where they were reading, without the document being fetched
again.

#### Scenario: A tailored resume offers its posting

- **WHEN** a saved resume whose run has a posting is opened
- **THEN** the page offers a control that opens that posting

#### Scenario: A document from a blank page offers nothing

- **WHEN** a document started from a blank page is opened
- **THEN** no posting control is shown, disabled or otherwise

#### Scenario: An unfinished run can still read its posting

- **WHEN** a run that is awaiting answers is opened
- **THEN** the posting control is offered

#### Scenario: The control is named for assistive technology

- **WHEN** the posting control is rendered without a written label
- **THEN** it carries an accessible name describing what it opens

#### Scenario: Closing the posting returns to the document unchanged

- **WHEN** the posting is opened and then closed
- **THEN** the resume is still displayed and was not fetched again

### Requirement: A library card offers the posting its resume was written for

The overflow menu on a library card SHALL offer the job posting the resume was written for,
carrying the reader to the posting view rather than presenting a second copy of it, so that the
two surfaces cannot come to show a posting differently.

The item SHALL be offered for any document that has a posting, **including one whose posting has
not been analyzed yet** — a candidate waiting on a run has the posting as the one thing there is to
read. It SHALL be **absent**, not listed-as-unavailable, for a document started from a blank page:
that document will never have a posting, and an entry captioned with a permanent refusal is worse
than no entry.

Whether a document has a posting SHALL be decided by the same fact on both the card and the
resume's own page, so a card cannot offer what the page then declines to show.

#### Scenario: A tailored document offers its posting from the card

- **WHEN** the overflow menu of a card for a tailored document is opened
- **THEN** it offers the job posting, addressed to the posting view for that document

#### Scenario: The offer stands while the interview is waiting

- **WHEN** the menu of a card whose run is awaiting answers is opened
- **THEN** the posting is offered

#### Scenario: An unanalyzed posting is still offered

- **WHEN** the menu of a card whose posting has not yet been analyzed is opened
- **THEN** the posting is offered, and the posting view shows it

#### Scenario: A document from a blank page offers nothing

- **WHEN** the menu of a card for a document started from a blank page is opened
- **THEN** no posting entry is shown, disabled or otherwise

#### Scenario: The card and the page agree

- **WHEN** a card offers the posting for a document
- **THEN** opening that document's posting view shows the posting rather than reporting that there
  is none

### Requirement: The posting view is addressable

The open posting SHALL be reflected in the page's address, so that the browser's back action closes
it, reloading the address re-opens it, and the address can be shared with someone entitled to the
run.

Opening and closing the posting SHALL preserve anything else the address carries.

#### Scenario: Opening the posting changes the address

- **WHEN** the candidate opens the posting
- **THEN** the page's address reflects that it is open

#### Scenario: The address opens the posting directly

- **WHEN** the page is opened at an address that reflects an open posting
- **THEN** the posting is shown without further interaction

#### Scenario: Back closes the posting

- **WHEN** the candidate opens the posting and then navigates back
- **THEN** the posting closes and the resume remains displayed

#### Scenario: Other state in the address survives

- **WHEN** the posting is opened and closed on an address carrying other state
- **THEN** that other state is unchanged

### Requirement: The posting is shown as readable prose, marked with the run's findings

The posting SHALL be presented as **the original text**, rendered as readable prose: its paragraphs
and its bulleted lists presented as such, rather than as one unbroken block or as lines broken
where the source happened to wrap.

Within that text, the occurrences of each requirement's recorded keywords SHALL be **marked with
that requirement's outcome** — evidenced by the tailored resume, or still a gap — and the marking
SHALL be explained by a legend, so that a colour is never the only thing carrying the meaning.

The marks SHALL be a **reading aid only**: the page SHALL NOT derive or display any count from
them. Requirement coverage SHALL continue to be reported by the run's own figures.

A requirement whose keywords do not appear in the text SHALL simply go unmarked; no placeholder
SHALL be shown in its place.

#### Scenario: The original text is shown

- **WHEN** the posting is opened
- **THEN** the text of the posting as it was submitted is displayed

#### Scenario: Paragraphs and lists are presented as such

- **WHEN** a posting containing paragraphs and a bulleted list is shown
- **THEN** its paragraphs read as paragraphs and its bullets as a list

#### Scenario: An evidenced requirement is marked as evidenced

- **WHEN** the posting contains a keyword of a requirement the tailored resume evidences
- **THEN** that occurrence is marked as evidenced

#### Scenario: A remaining gap is marked as a gap

- **WHEN** the posting contains a keyword of a requirement that remains a gap
- **THEN** that occurrence is marked as a gap

#### Scenario: The marking is legible without colour

- **WHEN** the marked posting is shown
- **THEN** a legend states what each mark means

#### Scenario: No count is derived from the marks

- **WHEN** the marked posting is shown
- **THEN** the page displays no figure counted from the marks

#### Scenario: An unmatched requirement leaves no trace

- **WHEN** a requirement's keywords do not occur in the posting text
- **THEN** nothing is marked for it and no placeholder is shown

### Requirement: The posting view fits the screen it is shown on

The posting SHALL be readable without horizontal scrolling at any supported width, including a
phone. Its container SHALL be bounded by the height of the viewport and SHALL scroll its content
vertically rather than extending past the screen, and long unbroken strings in the posting — a
pasted address, for instance — SHALL wrap rather than widen it.

The posting SHALL be fetched when it is opened rather than with the resume, and the page SHALL
report both a load in progress and a failed load rather than showing an empty posting.

#### Scenario: A long posting scrolls vertically within the screen

- **WHEN** a posting longer than the viewport is shown
- **THEN** its container stays within the viewport and its content scrolls vertically

#### Scenario: Nothing scrolls horizontally

- **WHEN** a posting containing a long unbroken string is shown at a narrow width
- **THEN** the string wraps and the view does not scroll horizontally

#### Scenario: The posting is fetched on opening

- **WHEN** the resume page is displayed and the posting has not been opened
- **THEN** the posting has not been fetched

#### Scenario: A failing load is reported

- **WHEN** the posting cannot be loaded
- **THEN** the view reports that it could not be loaded, rather than showing an empty posting

### Requirement: One offer asks which way to start

The Resumes section SHALL present a **single** way into a new document, and activating it SHALL ask
which way the candidate wants: a blank page, or a resume they already have.

The offer SHALL be named for the **question** rather than for either answer, so that activating it
cannot promise one outcome and then ask whether that outcome was intended.

Both answers SHALL be presented together, and choosing the import SHALL accept the file in the same
act — the candidate SHALL NOT have to confirm the choice and then separately begin an upload.

Neither answer SHALL create anything until it is chosen: opening the question SHALL have no effect.

Each answer SHALL state what it costs — that a blank page is free and that an import consumes an
allowance — and SHALL state the accepted file formats, **before** either is chosen.

#### Scenario: One offer leads the section

- **WHEN** the Resumes section is shown to a user who has documents
- **THEN** exactly one way to start a new document is offered, ahead of the documents

#### Scenario: The offer is named for the question

- **WHEN** the offer is shown
- **THEN** it is named for starting a resume rather than for starting a blank one

#### Scenario: Asking creates nothing

- **WHEN** the candidate activates the offer
- **THEN** the question is shown and no document has been created

#### Scenario: Both ways are offered together, with their costs

- **WHEN** the question is shown
- **THEN** both the blank page and the import are offered, each stating what it costs, and the
  accepted formats are stated

#### Scenario: The import takes the file in the same act

- **WHEN** the candidate supplies a file to the import answer
- **THEN** the import begins, without a separate step confirming the choice first

#### Scenario: Dismissing the question creates nothing

- **WHEN** the candidate dismisses the question without answering
- **THEN** no document has been created

#### Scenario: One way at a time

- **WHEN** one way is already under way
- **THEN** the other cannot be started, so a second document is never created unasked

### Requirement: An imported resume opens in the editor, populated

On a successful import the app SHALL open the new document in the editor, with the fields the
resume supplied already filled in, so the candidate's first act is to correct what was read rather
than to type what they already had.

The editor SHALL be the correction surface: the app SHALL NOT require the candidate to approve the
extraction in a separate step before the document exists.

#### Scenario: The import lands in the editor

- **WHEN** an import succeeds
- **THEN** the new document opens in the editor with its extracted fields populated

### Requirement: The import reports what went wrong, in terms the candidate can act on

The question SHALL stay open when an answer fails, so the candidate can try again without
reopening it, and SHALL distinguish, in what it tells them:

- a file whose format is not accepted, naming the formats that are;
- a file too large to accept;
- a file that yielded **too little text to build a resume from** — which is what a scanned or
  image-only document produces, and which SHALL NOT be reported as success nor as a generic
  failure;
- an exhausted allowance, which is not a failure of the file;
- any other failure, which SHALL leave the candidate able to try again.

No failure SHALL leave a document created but empty.

#### Scenario: An unsupported file names the accepted formats

- **WHEN** the candidate chooses a file of a format the import does not accept
- **THEN** the view says so and names the formats it accepts

#### Scenario: A scanned document is reported as unreadable, not as empty

- **WHEN** a chosen file yields too little text to build a resume from
- **THEN** the view says the file could not be read, and no document is created

#### Scenario: An exhausted allowance is reported as such

- **WHEN** the candidate's extraction allowance is spent
- **THEN** the view says so rather than reporting a problem with the file

#### Scenario: A failure leaves nothing behind

- **WHEN** an import fails for any reason
- **THEN** no document has been created

### Requirement: A document can be archived and restored

A document's menu SHALL offer to archive it. Archiving SHALL hide the document from the library's
default view, and SHALL NOT delete or change the resume, its posting, its interview answers, or any
cover letter written from it. An archived document's menu SHALL offer to restore it, which returns
it to the default view unchanged.

Archiving SHALL be owner-scoped. A request for a document that is missing or belongs to another
account SHALL receive the same not-found answer.

#### Scenario: Archiving hides a document without deleting it

- **WHEN** the owner archives a document
- **THEN** it no longer appears in the library's default view, and opening it by its address still
  shows it unchanged

#### Scenario: Restoring returns it

- **WHEN** the owner restores an archived document
- **THEN** it appears in the default view again

#### Scenario: Another account's document cannot be archived

- **WHEN** a caller archives a document they do not own
- **THEN** the request is refused as not found, and nothing changes

### Requirement: Archived documents have their own view

The library's filter row SHALL offer a more control that opens additional views, including
**Archived**. The archived view SHALL show only archived documents, with the origin filter and the
search still applying. The view SHALL be held in the address, so a reload or a shared link restores
it.

#### Scenario: The archived view lists only archived documents

- **WHEN** the owner chooses Archived from the more control
- **THEN** only archived documents are listed, and the address records the view

#### Scenario: The default view excludes archived documents

- **WHEN** the library opens with no view in the address
- **THEN** no archived document is listed

### Requirement: The library can be read as a list or a grid

The library SHALL offer a grid view and a list view, with a control to switch between them. The list
view SHALL show one row per document with its title, its match where there is one, any status that
needs the owner's attention, its date, and the same actions the card offers. The choice SHALL be
remembered on the device. With no remembered choice, a library of more than eight documents SHALL
open as a list.

#### Scenario: Switching to the list view

- **WHEN** the owner chooses the list view
- **THEN** each document is one row with its title and actions, and the choice holds on the next
  visit

#### Scenario: A large library opens as a list

- **WHEN** a library of more than eight documents opens with no remembered choice
- **THEN** it is shown as a list

### Requirement: The library is grouped by date

The library SHALL group documents under the headings Today, This week, This month and Earlier,
newest first, in both views. It SHALL NOT show a heading for an empty group.

#### Scenario: Documents fall under their date's heading

- **WHEN** the library holds a document from today and one from two months ago
- **THEN** the first is listed under Today and the second under Earlier, and no other heading is
  shown

### Requirement: Grid cards carry no repeated or idle information

A grid card SHALL show its status only when the status is something other than ready, and SHALL NOT
repeat the date when the document's title already contains it.

#### Scenario: A ready document shows no status badge

- **WHEN** a finished document is shown as a card
- **THEN** no "Ready" badge is shown, and a document that needs answers still shows that it does

### Requirement: A document shows the applications it belongs to

A library card and list row whose document is linked to an application SHALL show a chip naming the
company and the application's stage, as text, that opens the application, and SHALL indicate when
there is more than one. The chip SHALL be built from the document-link index and SHALL NOT widen
what the listing exposes.

#### Scenario: A tracked resume

- **WHEN** the library shows a resume linked to the Acme application in Interviewing
- **THEN** its card shows a chip reading Acme and Interviewing that opens that application

### Requirement: A tailored resume can be tracked from the library

The menu of a library card for a tailored document with a posting SHALL offer **Track this
application**, which creates the application from the run and opens it, or **Open application**
when one already links the document. The saved-resume page SHALL offer the same. A document started
from scratch SHALL NOT offer tracking.

#### Scenario: Tracking from the card menu

- **WHEN** the owner chooses Track this application on an untracked tailored resume
- **THEN** an application is created from it and opened

#### Scenario: Already tracked

- **WHEN** the card menu of a tracked resume is opened
- **THEN** it offers Open application instead of Track this application

### Requirement: A listed document's name stays out of telemetry

A document's name is candidate-authored free text and is the only free-text field a listing
carries. It SHALL be length-bounded, SHALL be deleted with the document it titles, and SHALL NOT be
recorded in traces, span attributes, or error reports.

#### Scenario: A name goes with its document

- **WHEN** the owner deletes a named document
- **THEN** no listing carries its name any more

### Requirement: A library card shows the resume itself

Each card for a finished resume SHALL show that resume's first page as its template draws it, with
the owner's edits, style and photo, scaled to the card. Until the resume has loaded, and for a
resume with no document, the card SHALL show its template's drawing. The page SHALL be decoration
only: hidden from assistive technology, not focusable and not pressable.

#### Scenario: Two resumes in one template are told apart

- **WHEN** the owner has two finished resumes in the same template with different names
- **THEN** each card shows its own resume's name and content

#### Scenario: An unchanged resume is not read again

- **WHEN** the owner returns to the library and a resume has not changed since its card was drawn
- **THEN** the card is drawn again without fetching that resume

#### Scenario: A changed resume is read again

- **WHEN** a resume has changed since its card was drawn, on any device
- **THEN** its card fetches it once and shows the change

#### Scenario: A resume with no document

- **WHEN** a card's run is waiting on its interview
- **THEN** the card shows the template drawing and fetches nothing
