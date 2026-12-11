## ADDED Requirements

### Requirement: The checklist has four steps in a fixed order

`libs/core` SHALL define the checklist's steps as one ordered constant: `profile`, `resume`,
`application`, `assessment`. The API and the web SHALL both read their order from it. A
`GetStartedViewSchema` SHALL describe the response: `closed`, and, when not closed, each step's
`id` and `done`.

#### Scenario: The order is the product's loop

- **WHEN** the steps are listed
- **THEN** they are, in order, build a career profile, create a resume, track an application, and
  test a skill

#### Scenario: The view validates

- **WHEN** a view with `closed: false` and the four steps is parsed
- **THEN** parsing succeeds and its type is inferred from the schema

### Requirement: Each step is decided from the record that proves it

`GET /me/get-started` SHALL decide each step on the server, on every read, from the owner's
records, and SHALL store nothing for it:

- `profile` is done when the owner has a career profile;
- `resume` is done when the owner has any resume, tailored or blank;
- `application` is done when the owner has any application, archived or not;
- `assessment` is done when the owner has any assessment result.

A step SHALL NOT be decided from the monthly allowance, the count of active applications, or
anything else that can return to zero while the record exists. The response SHALL carry only
the step ids and booleans, never a record's content or a count.

#### Scenario: A resume made on a paid plan stays ticked next month

- **WHEN** an owner on a paid plan has one resume and their monthly allowance has reset to zero
  used
- **THEN** the `resume` step is done

#### Scenario: An archived application counts

- **WHEN** an owner's only application is archived
- **THEN** the `application` step is done

#### Scenario: A step reflects what exists now

- **WHEN** an owner deletes their only resume
- **THEN** the next read reports the `resume` step as not done

#### Scenario: The response says nothing about the records

- **WHEN** the view is returned
- **THEN** it holds `closed` and, per step, `id` and `done`, and nothing else

#### Scenario: A failed read shows no guesses

- **WHEN** any store read fails
- **THEN** the request fails and is reported, and no step is reported as done or not done

### Requirement: The checklist closes for good

The account SHALL record when its checklist closed, in the profile's `get_started_closed_at`.
It SHALL close when the owner closes it (`POST /me/get-started/close`) or when a read finds every
step done. Once closed, `GET /me/get-started` SHALL answer `closed: true` without reading the
other stores, and the checklist SHALL NOT reopen. Closing again SHALL keep the first time.

#### Scenario: Finishing closes it

- **WHEN** a read finds all four steps done
- **THEN** the profile records `get_started_closed_at` and the response is `closed: true`

#### Scenario: The owner closes it early

- **WHEN** the owner closes the checklist with steps still open
- **THEN** `get_started_closed_at` is recorded and every later read answers `closed: true`

#### Scenario: It stays closed when a record goes away

- **WHEN** a closed checklist's owner deletes their only resume
- **THEN** the checklist stays closed

#### Scenario: Closing twice keeps the first time

- **WHEN** the close route is called on an already closed checklist
- **THEN** `get_started_closed_at` is unchanged

### Requirement: The checklist is a card in the expanded sidebar

While the checklist is open, the expanded sidebar SHALL show it as a card between the last
navigation group and Referral: a "Get started" heading, how many of the four steps are done as
text and as a progress meter, the four steps in order, and a control to close it. An open step
SHALL link to where it is done, and the first open step SHALL be marked as next. A done step
SHALL be marked done in words for assistive technology, not by an icon alone, and SHALL NOT be a
link. The collapsed icon rail SHALL NOT show the card.

The shell SHALL NOT request the checklist when the profile already records it as closed.

#### Scenario: A new account sees where to start

- **WHEN** an account with no records opens the app with the sidebar expanded
- **THEN** the card shows 0 of 4 done and the career profile step marked next, linking to the
  career profile

#### Scenario: Progress shows

- **WHEN** an account has a career profile and a resume
- **THEN** the card shows 2 of 4 done, those two steps marked done and not links, and the
  application step marked next

#### Scenario: Closing hides it at once

- **WHEN** the owner presses the card's close control
- **THEN** the card disappears and does not return on the next load

#### Scenario: A closed checklist costs no request

- **WHEN** the shell loads for an account whose profile records the checklist as closed
- **THEN** no request is made for it and no card is shown

#### Scenario: The icon rail stays clean

- **WHEN** the sidebar is collapsed to its icon rail
- **THEN** the card is not shown
