## ADDED Requirements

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
