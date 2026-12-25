# application-tracker Specification

## Purpose

TBD - created by archiving change application-tracker. Update Purpose after archive.

## Requirements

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
Offer, Accepted — each announcing its count to assistive technology, with no visible count — and
one **Closed** column holding rejected, withdrawn and no-response applications, collapsed by
default. A card in Closed SHALL name its
reason. Cards within a column SHALL be ordered by most recent activity.

A card SHALL show the role, company, location or work
mode when known, the salary the candidate asked for when recorded and otherwise the posted range
when known, the interest rating when set, and the number of days
in the current stage. After fourteen days in Applied or Screening, the days figure SHALL take the
warning treatment, conveyed by an icon as well as colour. A card SHALL NOT show posting text or
notes, and the board SHALL NOT fetch a company logo or make any third-party request.

#### Scenario: Closed applications are out of the way

- **WHEN** the owner opens the board with rejected and active applications
- **THEN** active cards are in their stage columns and the rejected ones are in a collapsed Closed
  column, each naming its reason once it is expanded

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

### Requirement: The application page has a Documents tab

The application page SHALL have a **Documents** tab listing the linked resumes and cover letters
with their name, a miniature, the match score where known and the date linked, each offering Open
and Unlink. The tab SHALL offer **Link a document**, a searchable picker over the non-archived
library. When no resume is linked, the tab SHALL offer **Tailor a resume for this job**. A link to a
deleted document SHALL be shown as deleted with Unlink. Board cards and list rows SHALL show that
an application has a linked resume or letter.

#### Scenario: Linking from the picker

- **WHEN** the owner chooses Link a document and picks a resume
- **THEN** it appears under the tab's resumes and the application's card shows a linked resume

#### Scenario: No resume yet

- **WHEN** an application with no linked resume opens its Documents tab
- **THEN** the tab offers to tailor a resume for this job

### Requirement: Tailoring starts from the application's posting

Choosing **Tailor a resume for this job** SHALL open the Tailor flow with the application's posting
in the job field, captioned as coming from that application and editable. The finished run SHALL be
linked to the application. An application with no posting SHALL lead the owner to paste it, on the
Posting tab or in the job field, before tailoring can start.

#### Scenario: Tailoring for a saved application

- **WHEN** the owner tailors from an application that has a posting
- **THEN** the job field holds that posting, and once the run is created the application links it

### Requirement: Resumes tailored before the tracker can be brought in

The Applications section SHALL offer, while the owner has finished tailored runs that no
application links, **Track resumes you have tailored**: a dialog listing those runs, selected by default,
with one stage for all (default Applied) and a company field on any run whose posting named none.
The empty state SHALL offer the same, and a dismissible banner SHALL offer it once per device on a
non-empty board.

#### Scenario: First visit with past work

- **WHEN** an owner with six untracked tailored resumes opens Applications for the first time
- **THEN** the empty state offers to track them, and confirming creates six applications in Applied

### Requirement: A posting from a tailored run is shown analysed

When an application links a tailored run whose posting it holds, the Posting tab SHALL show the
posting with the run's keyword marks and requirement outcomes, as the saved resume's posting view
does, and SHALL name the run it was analysed for.

#### Scenario: The analysed posting

- **WHEN** an application created from a tailored run opens its Posting tab
- **THEN** the posting's keywords are marked with the run's requirement outcomes

### Requirement: Mark as applied asks which documents were sent

The application page SHALL offer **Mark as applied** while the application is in Saved, opening a
dialog that chooses the resume (defaulting to the most recently linked), an optional cover letter,
the date (default today), and the salary asked for, with the currency and period prefilled from
the posted range. Moving a card to Applied on the board SHALL offer, without blocking
the move, to record what was sent, and an application past Saved with nothing recorded SHALL offer
it from the Documents tab. The Documents tab SHALL show the recorded documents in a **Sent**
section with the date, each opening the live document, and SHALL say when a sent document was
edited after it was recorded.

#### Scenario: Marking as applied

- **WHEN** the owner chooses Mark as applied, keeps the defaults and confirms
- **THEN** the application is in Applied and the Sent section names the resume and the date

#### Scenario: A resume edited after it was sent

- **WHEN** the owner edits a resume after recording it as sent
- **THEN** the Sent section says it was edited since it was sent

### Requirement: The application page has an Interviews tab

The application page SHALL have an **Interviews** tab listing upcoming rounds soonest first and past
rounds most recent first, each with its kind, local time (and own zone when different), format and,
on demand, prep notes or reflection. A round whose time has passed while still
scheduled SHALL ask how it went, offering to complete it with a reflection or cancel it. A
completed round SHALL offer to record that a thank-you was sent.

#### Scenario: A round that has just happened

- **WHEN** the owner opens the Interviews tab an hour after a scheduled round ended
- **THEN** the round asks how it went

### Requirement: Scheduling the first round suggests moving the stage

Scheduling a round on an application in Saved, Applied or Screening SHALL offer, in place, to move
the application to Interviewing, and SHALL NOT move it without the owner's choice.

#### Scenario: First round on a screening application

- **WHEN** the owner schedules a round on an application in Screening
- **THEN** the page offers to move it to Interviewing and the stage stays Screening until accepted

### Requirement: Cards show the next round

A board card and a list row SHALL show the day and local time of the application's next scheduled
round, when there is one.

#### Scenario: A card with a round on Tuesday

- **WHEN** an application has a round scheduled for Tuesday at 10:00
- **THEN** its card shows Tuesday 10:00

### Requirement: Applications opens with Up next

The Applications header SHALL carry **Up next** as a bell, marked while anything is overdue, due
today or due this week, and once per visit a short hint under it saying how many items are coming
up. Opening the bell SHALL show a card grouped into Overdue, Today and This week, at most five items
per group with a way to show all, and an action to add a reminder. When nothing is due the card
SHALL say so.

#### Scenario: Nothing due

- **WHEN** the owner has no overdue or upcoming items
- **THEN** the bell is unmarked, and its card says nothing is due and offers to add a reminder

#### Scenario: Something coming up

- **WHEN** the owner opens Applications with a reminder due today
- **THEN** the bell is marked, a hint says one item is coming up, and the bell opens the card with
  the reminder under Today

### Requirement: The application page shows its next steps

The application page SHALL show the application's open reminders and suggestions as **Next steps**,
in the At a glance summary on wide viewports and on the Overview tab, with an action to add a
reminder for the application. Board cards SHALL show when the application has something overdue or
due today.

#### Scenario: Adding a reminder from an application

- **WHEN** the owner adds a reminder from an application's Next steps
- **THEN** the reminder is on that application and listed in its Next steps

### Requirement: The sidebar counts what needs attention

The Applications entry in the sidebar SHALL include the number of overdue and today's items in its
accessible name when it is above zero, and SHALL NOT show a visible count. The count SHALL be
refreshed when the app regains focus and periodically while it is visible.

#### Scenario: Three things today

- **WHEN** the owner has one overdue item and two due today
- **THEN** the Applications entry is announced with three items needing attention and shows no
  number

### Requirement: Saved jobs open the board, in a short column

Saved SHALL be the board's first column, holding at most five cards by most recent activity; with
more, it SHALL end in a control naming the total that opens the list filtered to Saved. An empty
Saved column SHALL say saved jobs land there and SHALL link to the browser extension where it can
be installed and is not. A new application from the board SHALL start in Applied. At the widest
layout every column SHALL be in view without scrolling sideways.

#### Scenario: A saved job is on the board

- **WHEN** the owner saves a job (from the extension or the app) and opens the board
- **THEN** its card is in the Saved column, the first column

#### Scenario: A long wishlist stays short

- **WHEN** the owner has twelve saved jobs
- **THEN** the Saved column shows the five most recent and a control to show all 12, which opens
  the list filtered to Saved

#### Scenario: An empty Saved column points somewhere

- **WHEN** the owner has no saved jobs and uses a browser that can install the extension
- **THEN** the Saved column says saved jobs land there and links to the extension

#### Scenario: The whole pipeline fits

- **WHEN** the board is shown at 1440px wide beside the open navigation
- **THEN** all seven columns are in view without scrolling sideways
