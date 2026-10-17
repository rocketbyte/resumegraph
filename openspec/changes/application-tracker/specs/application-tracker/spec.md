# application-tracker — Delta

## ADDED Requirements

### Requirement: Applications are shown as a board or a list, held in the address

The Applications section SHALL present the owner's applications as a **board** or a **list**. The
chosen view, the search term, the archived view and the list's stage filter and sort SHALL be held
in the address, so a reload, a link or Back restores them, and setting one SHALL NOT discard the
others. Without a view in the address, the section SHALL use the view last chosen on the device,
else the board on wide viewports and the list on narrow ones.

#### Scenario: A reload keeps the view and the search

- **WHEN** the owner chooses the list view, searches for a company, and reloads
- **THEN** the list is shown filtered by that term

#### Scenario: The device remembers the view

- **WHEN** the owner chooses the list view and later opens the section with no view in the address
- **THEN** the list view is shown

### Requirement: The board has one column per pipeline stage and keeps closed applications aside

The board SHALL show one column per pipeline stage — Saved, Applied, Screening, Interviewing,
Offer, Accepted — each with its count, and one **Closed** column holding rejected, withdrawn and
no-response applications, collapsed by default to its count. A card in Closed SHALL name its
reason. Cards within a column SHALL be ordered by most recent activity.

A card SHALL show the role, company, a monogram derived from the company name, location or work
mode when known, the salary the candidate asked for when recorded and otherwise the posted range
when known, the interest rating when set, and the number of days
in the current stage. After fourteen days in Applied or Screening, the days figure SHALL take the
warning treatment, conveyed by an icon as well as colour. A card SHALL NOT show posting text or
notes, and the board SHALL NOT fetch a company logo or make any third-party request.

#### Scenario: Closed applications are out of the way

- **WHEN** the owner opens the board with rejected and active applications
- **THEN** active cards are in their stage columns and the rejected ones are counted in a collapsed
  Closed column, each naming its reason once it is expanded

#### Scenario: The card shows the ask

- **WHEN** an application has a posted range of €70–80k and an ask of €78k
- **THEN** its card shows the ask, labelled as asked

#### Scenario: A quiet application stands out

- **WHEN** an application has been in Applied for fifteen days
- **THEN** its card shows the days in stage with the warning treatment and an icon

#### Scenario: No third-party request for a card

- **WHEN** the board renders
- **THEN** no image or request is made to any origin other than the product's own

### Requirement: A card can be moved by pointer, touch, keyboard or menu, and every move is announced

The owner SHALL be able to move an application to another stage by dragging its card to a column,
by keyboard (lift, move between columns, drop, cancel), and by a **Move to…** item in the card's
menu. Dropping on Closed SHALL ask which closed stage. Each move SHALL be announced to assistive
technology in the active language. On narrow viewports the board SHALL show one column at a time
with the stage names as a tab strip, and moves SHALL be made from the menu.

A move SHALL be shown at once and SHALL be reversed, with a message, if the server refuses it.
Successive moves of one application SHALL reach the server in the order they were made.

#### Scenario: Moving by keyboard

- **WHEN** a keyboard user lifts a card in Applied, moves it to Screening and drops it
- **THEN** the application is in Screening and the move is announced

#### Scenario: Dropping on Closed asks why

- **WHEN** a card is dropped on the Closed column
- **THEN** the owner chooses Rejected, Withdrawn or No response before the move is made

#### Scenario: A refused move is undone

- **WHEN** the server refuses a stage change
- **THEN** the card returns to its column and a message says the move was not saved

### Requirement: The list is a sortable, filterable table

The list view SHALL show one row per application with its role and company, stage, applied date,
the posted salary range, the salary the candidate asked for, and last activity, SHALL sort by any
of those columns, and SHALL filter by stage. On narrow
viewports each row SHALL collapse to two lines without horizontal scrolling.

#### Scenario: Comparing asks across applications

- **WHEN** the owner sorts the list by the salary asked for
- **THEN** rows with an ask are ordered by it within each currency and period, and rows without one
  sort last

#### Scenario: Sorting by applied date

- **WHEN** the owner sorts the list by applied date
- **THEN** rows are ordered by applied date and applications never applied to sort last

### Requirement: Applications can be searched and archived

The section SHALL search applications by role, company and tag. The owner SHALL be able to archive
an application, which removes it from the board and list without deleting anything, and to view
archived applications and restore them.

#### Scenario: Search by tag

- **WHEN** the owner searches for a tag set on two applications
- **THEN** exactly those two are shown

#### Scenario: Archive and restore

- **WHEN** the owner archives an application and then restores it from the archived view
- **THEN** it leaves the board and later returns to its column

### Requirement: Adding an application asks only for the role and the company

Adding an application SHALL require only the role and the company, SHALL offer the stage (default
Saved), posting link, location and work mode, and SHALL keep salary and source behind a disclosure.
The add surface SHALL have its own address and SHALL open over the page it was opened from. On
creation the owner SHALL land on the new application's page.

#### Scenario: Two fields are enough

- **WHEN** the owner enters a role and a company and creates
- **THEN** the application exists in Saved and its page is shown

#### Scenario: Back closes the add surface

- **WHEN** the owner opens the add surface and presses Back
- **THEN** it closes and the page beneath is shown unchanged

### Requirement: Each application opens in a details sheet with a stage control and tabs

Each application SHALL open in a **details sheet** beside the board or list — from the right on wide
viewports, from the bottom on narrow ones — at its own address, so it can be linked and Back closes
it, showing its role, company and location, a **stage control**, and tabs held in the address. This
change SHALL provide the **Overview** tab (key facts, compensation and stage history), the
**Notes** tab (the activity log with a composer) and the **Posting** tab.

The stage control SHALL show the six pipeline stages in order with completed, current and later
stages distinguishable by shape and label as well as colour; choosing one SHALL move the
application there. It SHALL offer closing as rejected, withdrawn or no response, and a closed
application SHALL show its reason and offer **Reopen**, which returns it to the last pipeline stage
it held.

#### Scenario: Opening a tab by address

- **WHEN** the owner opens an application's address with the Notes tab named
- **THEN** the details sheet opens on Notes

#### Scenario: Reopening a closed application

- **WHEN** an application that was in Interviewing is closed as rejected and then reopened
- **THEN** it returns to Interviewing

### Requirement: The Posting tab keeps the posting the candidate applied to

The Posting tab SHALL let the owner paste, edit and save the posting text, SHALL show saved text
reflowed into paragraphs and bullets at a readable measure, and SHALL link to the original posting
in a new tab without passing the opener or referrer.

#### Scenario: A posting is pasted and kept

- **WHEN** the owner pastes a posting and saves it
- **THEN** reopening the tab shows it reflowed, with a link to the original if one is set

### Requirement: Deleting an application says what goes and what stays

Deleting an application SHALL ask for confirmation, and the confirmation SHALL state that its notes
and records are deleted and that the resumes and cover letters in the library are not.

#### Scenario: Confirming a delete

- **WHEN** the owner chooses Delete on an application
- **THEN** the confirmation names what is deleted and states that library documents are kept

### Requirement: A conflicting edit is reloaded, not lost

The page SHALL reload the application when saving its details is refused because it changed
elsewhere: it SHALL reload the application, SHALL keep the values the owner entered in the form, and SHALL tell
the owner to review and save again.

#### Scenario: Editing in two tabs

- **WHEN** the owner saves details in one tab after saving different details in another
- **THEN** the second tab reloads the application, keeps the typed values, and asks the owner to
  review and save

### Requirement: The tracker keeps its content out of analytics and the address

Analytics events from the Applications section SHALL record only the view, the action and stage
values. No role, company, amount, note or posting text SHALL appear in an analytics event or in the
address; a note being written SHALL NOT be persisted on the device.

#### Scenario: Moving a card is measured without content

- **WHEN** a card is moved and the move is recorded by analytics
- **THEN** the event names the stage moved to and nothing about the application

### Requirement: The tracker is offered on every plan and says so

The Applications section SHALL be fully usable on every plan, including the free plan with its
allowance spent, and SHALL show no upgrade prompt of its own. The plan catalog SHALL list the job
search tracker among what every plan includes, so the plan cards and the pricing page state it.

#### Scenario: The free plan card

- **WHEN** a visitor reads the Free plan's card
- **THEN** it lists the job search tracker

#### Scenario: No allowance needed

- **WHEN** a free account with no allowance left opens Applications
- **THEN** every tracker action is available

### Requirement: Notes discourage recording people

The notes composer SHALL carry a hint asking the candidate to keep names and contact details of
other people out of their notes. No tracker form SHALL offer a field for a person.

#### Scenario: Writing a note

- **WHEN** the owner focuses an empty notes composer
- **THEN** the hint about leaving out names and contact details is shown
