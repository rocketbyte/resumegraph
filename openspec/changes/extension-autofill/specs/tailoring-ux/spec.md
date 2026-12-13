## ADDED Requirements

### Requirement: Background resumes are announced in the app

Wherever its owner is in the app, a resume being written in the background SHALL be announced as
being written for its job, and SHALL be announced once when it is ready or could not be finished,
with a way to open it. The app SHALL look for such resumes on arrival and when the window regains
focus, and SHALL look again periodically only while one is in flight.

#### Scenario: Written while the candidate works

- **WHEN** a background resume is being written and the candidate is in the app
- **THEN** a notice says a resume is being written for that job, and is replaced by "ready" with
  an Open action when it is done

#### Scenario: It could not be finished

- **WHEN** a background resume fails
- **THEN** a notice says it could not be finished for that job, with an Open action that leads to
  the retry
