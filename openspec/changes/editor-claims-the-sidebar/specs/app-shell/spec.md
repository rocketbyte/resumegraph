## ADDED Requirements

### Requirement: A screen may claim the sidebar's width while it is open

A screen whose content needs the full width SHALL be able to **claim** the sidebar, collapsing it
for as long as that screen is open, and SHALL release it on leaving. The resume editor SHALL claim
it; no other screen does.

A claim SHALL take width and SHALL NOT give it: claiming a sidebar the candidate has already
collapsed SHALL change nothing on screen.

Releasing a claim SHALL restore **the candidate's own choice**, not a remembered value. A sidebar
they had open SHALL come back open; one they had already collapsed SHALL stay collapsed. Because
the choice is never overwritten while a claim is up, there SHALL be no exit — navigation, back,
sign-out, reload or a closed tab — that leaves the sidebar holding a value the candidate did not
choose.

A claim SHALL NOT be persisted. What is stored on the device SHALL remain exactly what the
candidate set with the toggle, so a session that ends inside a claiming screen SHALL NOT teach the
app that this device prefers a collapsed sidebar.

The candidate SHALL be able to overrule a claim from the ordinary toggle, and that decision SHALL
survive leaving the claiming screen — a control that appeared not to respond, or a choice the shell
undid on the way out, is worse than never having claimed the width.

The claim SHALL be made when the screen has the content it claimed the width FOR, not when its
route is entered, so that a route which turns out to be an error or an empty state does not move
the shell on its way to saying so.

When the sidebar changes width, the shell SHALL hide or restore the sidebar FIRST and only then
tell the layout that the room changed, after a pause long enough that the sidebar has demonstrably
finished moving. A screen that sizes its content to the room it has SHALL therefore re-fit into a
column that stopped changing some time ago, and the sidebar moving and the content re-fitting SHALL
read as one thing following another rather than as two animations running over each other.

If the sidebar moves again during that pause, the pending re-fit SHALL be abandoned rather than
allowed to land late and describe a layout that no longer exists.

The pause SHALL NOT depend on an animation having run, so that a candidate who has asked for
reduced motion still gets content that fits the room it has.

#### Scenario: The editor takes the width while it is open

- **WHEN** a candidate opens the resume editor and its document is on the page
- **THEN** the sidebar collapses to its rail and the editor takes the width

#### Scenario: A loading screen does not move the shell

- **WHEN** the editor's route is open but its document has not loaded
- **THEN** the sidebar has not moved

#### Scenario: An open sidebar comes back

- **WHEN** a candidate whose sidebar was expanded leaves the editor
- **THEN** the sidebar is expanded again

#### Scenario: A collapsed sidebar is not handed back

- **WHEN** a candidate who had already collapsed the sidebar opens the editor and then leaves it
- **THEN** the sidebar is collapsed throughout, and nothing about it changes at either boundary

#### Scenario: A claim is never stored as a choice

- **WHEN** a claiming screen has collapsed the sidebar
- **THEN** the stored choice is still whatever the candidate last set, and is unchanged by the claim

#### Scenario: The candidate can overrule a claim

- **WHEN** a candidate expands the sidebar while a screen is claiming it
- **THEN** the sidebar expands, and it is still expanded after they leave that screen

#### Scenario: The menu hides first, then the content re-fits

- **WHEN** the sidebar collapses or expands
- **THEN** the sidebar moves immediately, nothing re-measures the room for a beat afterwards, and
  the content then fits the room it has

#### Scenario: Reduced motion still re-fits

- **WHEN** the sidebar changes width with no animation
- **THEN** the content is still told the room changed after the same pause, and still fits it

#### Scenario: A re-fit pending when the sidebar moves again is abandoned

- **WHEN** the sidebar moves again before a pending re-fit has run
- **THEN** that re-fit does not run, and the content re-fits once for the layout it ends in
