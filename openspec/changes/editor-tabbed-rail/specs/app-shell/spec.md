## ADDED Requirements

### Requirement: The shell's bar carries the current screen's actions

The application shell's top bar SHALL provide a place for the **current screen's own primary
actions**, so that a screen with actions does not have to draw a second bar of its own above its
content.

The actions SHALL be presented before the account controls, which belong to the shell rather than
to the screen.

A screen with no actions SHALL leave no gap where they would be.

A screen SHALL supply its actions without every screen between it and the shell having to carry
them: a screen that has none SHALL need no knowledge of the mechanism.

Actions rendered outside a shell — in a test, or a standalone surface — SHALL be rendered in place
rather than discarded, so that a screen's controls cannot silently disappear when it is mounted
somewhere unexpected.

#### Scenario: A screen's actions appear in the shell's bar

- **WHEN** a screen supplies primary actions
- **THEN** they appear in the shell's top bar, before the account controls, and the screen draws no
  bar of its own

#### Scenario: A screen without actions leaves no gap

- **WHEN** a screen supplies no actions
- **THEN** the bar shows no empty space where they would be

#### Scenario: Actions survive being rendered outside the shell

- **WHEN** a screen supplying actions is rendered without a shell around it
- **THEN** its actions are rendered in place rather than dropped
