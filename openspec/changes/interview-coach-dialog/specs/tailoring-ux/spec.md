## MODIFIED Requirements

### Requirement: Interview is presented one question at a time

The SPA SHALL present the run's interview in a **dialog** over the current page. The dialog SHALL
open on a **briefing** that states how many questions there are and how to answer them, and SHALL
then present the run's questions **one at a time**, each on its own card showing the requirement
it closes and a free-text answer. Each card SHALL display its **position in the set as
"Question N of M"**, where N is the question's 1-based index and M is the total number of
questions returned by the run, together with a progress indicator of the answered questions.

The app SHALL advance to the next question only after the current one is answered. The candidate
SHALL be able to go **back** to an answered question, which SHALL show the answer they gave so it
can be changed. The app SHALL submit all collected answers together in **one** request when the
last question is answered.

The questions presented SHALL be exactly the static array returned by the create-run endpoint, in
order. The interview SHALL NOT call a model to produce, rephrase, score, or follow up on a
question or an answer.

#### Scenario: The interview opens on a briefing

- **WHEN** a run reaches the interview
- **THEN** a dialog opens stating the number of questions and how to answer, and the first
  question is shown only after the candidate starts

#### Scenario: Questions advance sequentially

- **WHEN** the candidate answers the current question and advances
- **THEN** the next unanswered question is shown until none remain

#### Scenario: An answered question can be revisited

- **WHEN** the candidate goes back from a later question
- **THEN** the previous question is shown with the answer they gave, and a changed answer
  replaces it

#### Scenario: Every question shows its number and the total

- **WHEN** a question is displayed
- **THEN** it is labelled with its 1-based position and the total question count

#### Scenario: All answers are submitted as one batch

- **WHEN** the last question is answered
- **THEN** the app submits the full set of answers to the answers endpoint in a single request

#### Scenario: The interview makes no model calls

- **WHEN** the candidate moves through the whole interview
- **THEN** no request other than the single batched answers submission is made, and the displayed
  questions are unchanged from those the create-run response supplied

### Requirement: The interview shows the target job it is interviewing for

When the create-run response carries a job summary, the interview's briefing SHALL display the
target role — its title, the hiring company when the posting named one, and the required
keywords — and every question card SHALL name the role, so the candidate knows what they are
answering against. When no job summary is present, the dialog SHALL omit those details rather
than render placeholder content.

#### Scenario: Target job is shown from the run's own analysis

- **WHEN** a run whose response includes a job summary reaches the interview
- **THEN** the target title, company, and keywords from that summary are displayed

#### Scenario: Absent job summary omits the panel

- **WHEN** a run's response carries no job summary
- **THEN** no target-job details are rendered and no placeholder values are shown

## ADDED Requirements

### Requirement: An unfinished interview is continued in place

The SPA SHALL open the interview dialog over the page the candidate is on, without navigating,
when they continue a run that is waiting on answers — from the library's card, list row or card
menu, or from the saved-resume page. Finishing it SHALL lead to the finished resume. Closing the dialog before the
last answer SHALL first ask for confirmation, stating that answers are only sent at the end and
that the resume stays waiting on answers.

#### Scenario: Continuing from the library

- **WHEN** the candidate chooses to continue an unfinished interview from the library
- **THEN** the interview dialog opens over the library and the address does not change

#### Scenario: Leaving mid-way asks first

- **WHEN** the candidate closes the dialog after answering or typing
- **THEN** they are asked to confirm, and choosing to keep answering returns them to the same
  question with their answer intact
