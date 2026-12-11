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

`GET /me/get-started` SHALL decide each step on the server, on every read, from the owner's own
records, and SHALL store nothing for it. A step is done when the owner has, respectively, a
career profile, any resume, any application, or any assessment result.

#### Scenario: A blank resume counts

- **WHEN** an owner's only resume was started blank
- **THEN** the `resume` step is done

#### Scenario: A step reflects what exists now

- **WHEN** an owner deletes their only resume
- **THEN** the next read reports the `resume` step as not done

#### Scenario: A failed read shows no guesses

- **WHEN** any store read fails
- **THEN** the request fails and is reported, and no step is reported as done or not done

### Requirement: A step never rests on a counter that resets

No step SHALL be decided from the monthly allowance, the count of active applications, or any
other value that can return to zero while the record behind the step still exists.

#### Scenario: A resume made on a paid plan stays ticked next month

- **WHEN** an owner on a paid plan has one resume and their monthly allowance has reset to zero
  used
- **THEN** the `resume` step is done

#### Scenario: An archived application counts

- **WHEN** an owner's only application is archived
- **THEN** the `application` step is done

### Requirement: The view says nothing about the records

The response SHALL carry only `closed` and, per step, its `id` and `done`: never a record's
content, title or count.

#### Scenario: Only ids and booleans

- **WHEN** the view is returned for an owner with records
- **THEN** it holds `closed` and, per step, `id` and `done`, and nothing else

### Requirement: The checklist closes for good

The account SHALL record when its checklist closed, in the profile's `get_started_closed_at`.
It SHALL close when the owner closes it (`POST /me/get-started/close`) or when a read finds every
step done. Once closed it SHALL NOT reopen, and closing again SHALL keep the first time.

#### Scenario: Finishing closes it

- **WHEN** a read finds all four steps done
- **THEN** the profile records `get_started_closed_at` and the response is `closed: true` with
  `completed: true`, and every later read is `closed: true` without `completed`

#### Scenario: The owner closes it early

- **WHEN** the owner closes the checklist with steps still open
- **THEN** `get_started_closed_at` is recorded and every later read answers `closed: true`

#### Scenario: It stays closed when a record goes away

- **WHEN** a closed checklist's owner deletes their only resume
- **THEN** the checklist stays closed

#### Scenario: Closing twice keeps the first time

- **WHEN** the close route is called on an already closed checklist
- **THEN** `get_started_closed_at` is unchanged

### Requirement: A closed checklist costs nothing

Once the checklist is closed, `GET /me/get-started` SHALL answer `closed: true` without reading
any store but the profile, and the shell SHALL NOT request it when the profile it already holds
records the checklist as closed.

#### Scenario: The route reads only the profile

- **WHEN** the route is called for a closed checklist
- **THEN** it answers `closed: true` and reads no career profile, resume, application or
  assessment record

#### Scenario: The shell makes no request

- **WHEN** the shell loads for an account whose profile records the checklist as closed
- **THEN** no request is made for it and no card is shown

### Requirement: The checklist is a card in the expanded sidebar

While the checklist is open, the expanded sidebar SHALL show it as a card between the last
navigation group and Referral, with a "Get started" heading, how many of the four steps are done
as text and as a progress meter, the steps in order, and a control that closes it. The collapsed
icon rail SHALL NOT show the card.

#### Scenario: A new account sees where to start

- **WHEN** an account with no records opens the app with the sidebar expanded
- **THEN** the card shows 0 of 4 done and lists the four steps

#### Scenario: Closing hides it at once

- **WHEN** the owner presses the card's close control
- **THEN** the card disappears and does not return on the next load

#### Scenario: The icon rail stays clean

- **WHEN** the sidebar is collapsed to its icon rail
- **THEN** the card is not shown

### Requirement: Each step shows whether it is done and where to do it

An open step SHALL link to where it is done, and the first open step SHALL be marked as next. A
done step SHALL NOT be a link, and SHALL be marked done in words for assistive technology, not by
an icon alone.

#### Scenario: The first open step leads

- **WHEN** an account with no records sees the card
- **THEN** the career profile step is marked next and links to the career profile

#### Scenario: Progress shows

- **WHEN** an account has a career profile and a resume
- **THEN** the card shows 2 of 4 done, those two steps marked done and not links, and the
  application step marked next

### Requirement: Finishing is marked once

When the view arrives with `completed: true`, the card SHALL show that every step is done, as a
status a screen reader announces, and SHALL hide itself after a few seconds. Motion on the card
SHALL run only when the device allows motion.

#### Scenario: The last step done

- **WHEN** the shell receives `{ closed: true, completed: true }`
- **THEN** the card says "You're all set" with no step links, then hides

### Requirement: The checklist is counted without identifying anyone

The web SHALL count `get-started-completed` when it receives `completed: true` and
`get-started-closed` when the owner closes the card with steps open, through the existing
cookieless analytics, with no properties.

#### Scenario: Closing early is counted

- **WHEN** the owner closes the card with two steps open
- **THEN** one `get-started-closed` event is sent, naming no step and no account
