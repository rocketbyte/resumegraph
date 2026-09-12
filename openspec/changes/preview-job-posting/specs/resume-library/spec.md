# resume-library — Delta

## ADDED Requirements

### Requirement: The saved résumé can open the posting it was tailored against

The saved-résumé page SHALL offer, among the actions grouped with the document's identity, a
control that opens **the job posting the résumé was tailored against**.

The control SHALL be present whenever the run has a posting, **including a run that has not
finished** — a candidate whose interview is still waiting is the one most likely to want to read
it. It SHALL be **absent**, not disabled, for a document started from a blank page, which has no
posting.

The control SHALL be identified by an icon with an accessible name rather than by a written label,
so that it costs the header no room that the document's own actions need. The page's **primary**
action SHALL keep its label.

The posting SHALL open **over** the résumé rather than replacing it, so that closing it returns the
candidate to the document exactly where they were reading, without the document being fetched
again.

#### Scenario: A tailored résumé offers its posting

- **WHEN** a saved résumé whose run has a posting is opened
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
- **THEN** the résumé is still displayed and was not fetched again

### Requirement: A library card offers the posting its résumé was written for

The overflow menu on a library card SHALL offer the job posting the résumé was written for,
carrying the reader to the posting view rather than presenting a second copy of it, so that the
two surfaces cannot come to show a posting differently.

The item SHALL be offered for any document that has a posting, **including one whose posting has
not been analyzed yet** — a candidate waiting on a run has the posting as the one thing there is to
read. It SHALL be **absent**, not listed-as-unavailable, for a document started from a blank page:
that document will never have a posting, and an entry captioned with a permanent refusal is worse
than no entry.

Whether a document has a posting SHALL be decided by the same fact on both the card and the
résumé's own page, so a card cannot offer what the page then declines to show.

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
- **THEN** the posting closes and the résumé remains displayed

#### Scenario: Other state in the address survives

- **WHEN** the posting is opened and closed on an address carrying other state
- **THEN** that other state is unchanged

### Requirement: The posting is shown as readable prose, marked with the run's findings

The posting SHALL be presented as **the original text**, rendered as readable prose: its paragraphs
and its bulleted lists presented as such, rather than as one unbroken block or as lines broken
where the source happened to wrap.

Within that text, the occurrences of each requirement's recorded keywords SHALL be **marked with
that requirement's outcome** — evidenced by the tailored résumé, or still a gap — and the marking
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

- **WHEN** the posting contains a keyword of a requirement the tailored résumé evidences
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

The posting SHALL be fetched when it is opened rather than with the résumé, and the page SHALL
report both a load in progress and a failed load rather than showing an empty posting.

#### Scenario: A long posting scrolls vertically within the screen

- **WHEN** a posting longer than the viewport is shown
- **THEN** its container stays within the viewport and its content scrolls vertically

#### Scenario: Nothing scrolls horizontally

- **WHEN** a posting containing a long unbroken string is shown at a narrow width
- **THEN** the string wraps and the view does not scroll horizontally

#### Scenario: The posting is fetched on opening

- **WHEN** the résumé page is displayed and the posting has not been opened
- **THEN** the posting has not been fetched

#### Scenario: A failing load is reported

- **WHEN** the posting cannot be loaded
- **THEN** the view reports that it could not be loaded, rather than showing an empty posting
