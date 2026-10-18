# application-tracker — Delta

## ADDED Requirements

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

The Applications entry in the sidebar SHALL show the number of overdue and today's items when it is
above zero, SHALL show nothing when it is zero, and SHALL include the count in its accessible name.
The count SHALL be refreshed when the app regains focus and periodically while it is visible.

#### Scenario: Three things today

- **WHEN** the owner has one overdue item and two due today
- **THEN** the Applications entry shows 3 and is announced with three items needing attention
