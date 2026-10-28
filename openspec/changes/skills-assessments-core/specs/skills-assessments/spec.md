# skills-assessments — Delta

## REMOVED Requirements

### Requirement: The Assessments section announces skills tests

**Reason**: The section is built; the announcement page is replaced by the topic list.
**Migration**: The sidebar row and `/assessments` stay. The Soon badge is removed and the page
lists topics (see "Topics come from the career profile's skills").

## ADDED Requirements

### Requirement: Topics come from the career profile's skills

The web application SHALL list Assessments as the last row of the sidebar's Workspace group,
linking to `/assessments`. That page SHALL list one topic per skill in the owner's career
profile, drawn from its skills groups: trimmed, without empties or items over 60 characters,
deduplicated by a case-, accent- and whitespace-insensitive key keeping the first spelling, in
profile order, and at most 40. Topics SHALL be derived without a model call. Each topic SHALL
show its best score, or that it has not been taken, and its number of attempts. A topic the owner
has a result for but which is no longer in the profile SHALL still be listed with that result.

#### Scenario: A profile with skills

- **WHEN** the owner, whose career profile lists "TypeScript", "typescript " and "Kubernetes",
  opens Assessments
- **THEN** two topics are shown, "TypeScript" and "Kubernetes", each marked not taken

#### Scenario: No career profile yet

- **WHEN** an owner without a career profile opens Assessments
- **THEN** the page says the first tailored resume creates the profile the topics come from, and
  links to tailoring

#### Scenario: A skill removed after a result

- **WHEN** the owner removes "Kubernetes" from their profile after scoring 75% on it
- **THEN** Assessments still lists Kubernetes with 75% and offers Retake

### Requirement: A topic page describes the assessment and starts it

Opening a topic SHALL show a full-screen page without the sidebar at `/assessments/{topic}`, with
a way back to Assessments, what the assessment covers and evaluates, its number of questions (12:
four each at easy, medium and hard), an estimated time, and the owner's previous best and latest
result when there is one. Start SHALL be enabled only once the questions are ready. While the
service generates a topic not yet available, the page SHALL say so and keep checking for at most
three minutes, then offer to try again.

#### Scenario: A topic that is ready

- **WHEN** the owner opens a topic whose questions are available
- **THEN** the page shows 12 questions across three levels and an enabled Start

#### Scenario: A topic being generated

- **WHEN** the owner opens a topic the service has not generated before
- **THEN** the page says the questions are being prepared, Start is disabled, and Start enables
  without a reload once they are ready

#### Scenario: The service is not configured or down

- **WHEN** the assessment service is unavailable
- **THEN** the page says assessments are unavailable right now, the failure is reported, and the
  rest of the app is unaffected

### Requirement: The take flow is a guided, recoverable wizard

Starting SHALL open a full-screen take flow showing one question at a time with a progress bar
from the first question to the last, a timer counting up from Start at the top, the question's
position ("Question 3 of 12") and level, and Back and Next at the bottom. Answers SHALL be chosen
with the component for the question's kind: a single-choice question with radio options and a
multiple-choice question with checkboxes. A question of a kind with no component SHALL be shown as
unsupported and skippable, never failing the take. Next SHALL require an answer, the last question
SHALL offer Finish instead, and Back SHALL keep earlier answers. Reloading the page SHALL resume the
same attempt with its answers and timer, and leaving mid-take SHALL ask for confirmation. The flow
SHALL be fully operable by keyboard, and the correct answers SHALL NOT be available to the browser
before Finish.

#### Scenario: Answering and moving on

- **WHEN** the owner picks an option on question 1 and presses Next
- **THEN** question 2 is shown, the progress bar advances, and Back returns to question 1 with
  its option still chosen

#### Scenario: Reloading mid-take

- **WHEN** the owner reloads the page on question 7
- **THEN** question 7 is shown with the six earlier answers kept and the timer continuing

#### Scenario: Leaving mid-take

- **WHEN** the owner chooses to go back to the topic during a take
- **THEN** they are asked to confirm before the attempt is abandoned

#### Scenario: A multiple-choice question

- **WHEN** a question allows several answers
- **THEN** its options are checkboxes, and Next is enabled once at least one is chosen

### Requirement: Finishing grades on the server and shows the result

Finish SHALL send the answers for grading on the server and show a results screen: the score as
a percentage, a verdict for its band, the score per level, the time taken, and a review of every
question with the owner's answer, the correct answer and the explanation. The results screen SHALL
offer Retake (a new attempt) and a way back to Assessments, where the topic SHALL then show the
new score. Grading the same attempt twice SHALL count one attempt. A failed grade SHALL keep the
answers and offer to try again. The owner's answers SHALL NOT be stored.

#### Scenario: A finished attempt

- **WHEN** the owner finishes with 9 of 12 correct
- **THEN** the results show 75%, "Strong", the per-level scores, the time, and the review; and
  Assessments then shows 75% as the topic's best

#### Scenario: A lower retake

- **WHEN** the owner retakes a topic with a best of 75% and scores 50%
- **THEN** the latest result shows 50%, the best stays 75%, and the attempts count is 2

#### Scenario: A grade that fails

- **WHEN** grading fails because the service is down
- **THEN** the results screen says the answers were not lost and offers Try again, which grades
  the same attempt once it succeeds, and the failure is reported for retry by resend

### Requirement: A result records scores, never answers

The system SHALL keep one record per account and topic holding the topic, the number of
attempts, the best and latest score (score, total, percentage, date, time taken) and whether it
is published. It SHALL hold no question, answer or assessment id. The owner SHALL be able to
delete a topic's result. Account deletion SHALL erase every result, and the data inventory SHALL
list the store.

#### Scenario: Deleting a result

- **WHEN** the owner deletes their Kubernetes result
- **THEN** the topic shows as not taken, and the result is gone from every public link

#### Scenario: Deleting the account

- **WHEN** the owner deletes their account
- **THEN** every assessment result of theirs is erased

### Requirement: The assessment service learns nothing about the candidate

Requests to the assessment service SHALL carry only the topic name and fixed wording about style,
plus the answers when grading. They SHALL carry no resume text, no account identifier, and no
other personal data. The service key SHALL be a runtime secret used only by the API, never sent
to a browser.

#### Scenario: Preparing a topic

- **WHEN** the API asks the service for a topic
- **THEN** the request body holds the topic, the style constant, the question count and the
  locale, and nothing else

### Requirement: Assessments are free and rate limited

Preparing and grading SHALL draw no allowance on any plan. Each SHALL be limited per account per
hour (`assessment_prepare` 60, `assessment_grade` 30, configurable), answering `429` with
`Retry-After` when exceeded.

#### Scenario: Too many grades

- **WHEN** an account sends a 31st grade within an hour
- **THEN** it is refused with `429` and `Retry-After`, and no allowance is drawn by any of them

### Requirement: The owner chooses which scores are public

A result SHALL be private by default. The results screen and the topic SHALL let the owner turn
"Show on my public resume" on or off per topic, and the change SHALL take effect on every shared
link at once.

#### Scenario: Publishing a score

- **WHEN** the owner turns on "Show on my public resume" for Kubernetes
- **THEN** every link the owner shares shows Kubernetes with its best score
