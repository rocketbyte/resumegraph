# skills-assessments — Delta

## ADDED Requirements

### Requirement: A retake brings new questions

The system SHALL serve each attempt from a pool of up to 100 questions per topic, shared by every
account. An account's place in the pool SHALL move only when an attempt is graded, using the
position recorded with the paper by the service, never one sent by a client. A retake SHALL mix in
two to four earlier questions. Once the pool is spent, questions SHALL be drawn at random from it.
Reloading an unfinished take SHALL serve the same paper.

#### Scenario: Retaking a topic

- **WHEN** the owner finishes Kubernetes and starts it again
- **THEN** the paper holds new questions with two to four from before mixed in

#### Scenario: Reloading mid-take

- **WHEN** the owner reloads the page during a take
- **THEN** the same paper is served and their place in the pool has not moved

#### Scenario: A client asks for another place

- **WHEN** a request to prepare or grade carries a position of its own
- **THEN** it is ignored

#### Scenario: A spent pool

- **WHEN** the owner has seen every question on a topic
- **THEN** each retake is drawn at random from the pool

### Requirement: Questions are built when the candidate starts

Opening a topic's page SHALL ask nothing of the assessment service. The page SHALL say in one line
what kind of test it is, list the rules of taking it, and offer a choice of language, defaulting to
the app's language when it is one of them. Start and Retake SHALL ask for the next questions, showing that they are being
built until they arrive. Each language SHALL have its own questions and its own place in them.

#### Scenario: Viewing a topic

- **WHEN** the owner opens Kubernetes and leaves without pressing Start
- **THEN** no request reaches the assessment service

#### Scenario: Starting

- **WHEN** the owner presses Start and new questions are needed
- **THEN** the page says the questions are being built, and the take opens when they are ready

#### Scenario: Changing language

- **WHEN** the owner has taken Kubernetes in English and starts it in French
- **THEN** the French questions start from the beginning, and the English place is kept

## MODIFIED Requirements

### Requirement: A result records scores, never answers

The system SHALL keep one record per account and topic holding the topic, the number of
attempts, the best and latest score (score, total, percentage, date, time taken), whether it
is published, and the account's position in the topic's questions. It SHALL hold no question,
answer or assessment id, and the position SHALL NOT be returned to a browser. The owner SHALL be
able to delete a topic's result. Account deletion SHALL erase every result, and the data inventory
SHALL list the store.

#### Scenario: Deleting a result

- **WHEN** the owner deletes their Kubernetes result
- **THEN** the topic shows as not taken, and the result is gone from every public link

#### Scenario: Deleting the account

- **WHEN** the owner deletes their account
- **THEN** every assessment result of theirs is erased

### Requirement: The assessment service learns nothing about the candidate

Requests to the assessment service SHALL carry only the topic name, fixed wording chosen by kind of
skill, the language chosen, counts, a position in the topic's questions and the attempt number, plus the answers when
grading. They SHALL carry no resume text, no account identifier, no profile group name and no other
personal data. The service key SHALL be a runtime secret used only by the API, never sent to a
browser.

#### Scenario: Preparing a topic

- **WHEN** the API asks the service for a topic
- **THEN** the request body holds the topic, the fixed brief, the counts, the language chosen, the audience
  and tone constants, the position and the attempt number, and nothing else
