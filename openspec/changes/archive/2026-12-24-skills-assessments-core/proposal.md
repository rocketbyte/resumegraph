# skills-assessments-core

## Why

Many employers send an aptitude or technical test before the interview, and a candidate who has
never practised walks into it cold. `skills-assessments-soon` (#145) put the section in the menu.
This change builds it. The candidate tests the skills their own career profile claims, sees an
honest score, and can choose to show a verified score on their public resume link. That gives
the link something a PDF cannot have.

## What Changes

- **Topics from the career profile.** `/assessments` lists one topic per skill in the candidate's
  career profile (its `skills` groups), deduplicated, with each topic's best and latest score. The
  topics are derived from the profile, with no model call. With no profile, the page explains
  that the first tailored resume creates one and links there.
- **A standalone topic page** (`/assessments/:topic`), full screen without the rail. It has a way
  back, what the assessment covers and evaluates, the number of questions, the three difficulty
  levels, an estimated time and the candidate's previous result. A Start button is enabled once
  the questions are ready. A topic nobody has requested yet is generated on first open, and the
  page says so while it waits.
- **The take flow** (`/assessments/:topic/take`), full screen. A progress bar runs from the
  first question to the last, a timer counts up at the top, the question is highlighted, and Back
  and Next sit at the bottom, with Finish on the last question. Answers are kept if the page is
  reloaded, and leaving mid-way asks first.
- **Answer components by kind.** The answer components are looked up by the question's kind:
  single choice (radio) and multiple choice (checkbox) ship now. Every question the provider
  serves today is single choice. The checkbox component is built and tested, and appears when the
  provider serves a multiple-choice question. Text and code answers are later kinds in the same
  registry.
- **Scoring and results.** Finish grades the answers on the server and shows a results screen:
  the score as a ring, a verdict, the score per difficulty level, the time taken, and a review of
  each question with the correct answer and why. The page then offers Retake, and back to
  Assessments, where the new score now appears.
- **Scores on the public link, opt-in per topic.** Nothing is public by default. On a result the
  owner can turn on "Show on my public resume" for that topic. Every shared resume link then
  shows a **Verified skills** panel beside the resume: each chosen topic's best score and the
  date it was earned, marked as taken on Resume Graph. Turning it off removes it from every link
  at once.
- **Free and rate limited.** Assessments draw no allowance. Preparing and grading are limited
  per account per hour (`assessment_prepare`, `assessment_grade`).
- **A provider port and its one adapter.** `AssessmentProvider` in `libs/core` (prepare a topic,
  grade answers) is implemented by a Synapset adapter, our own assessment service, over its
  server-to-server API. The key is a runtime secret (`SYNAPSET_API_KEY`) and the URL is
  non-secret config (`SYNAPSET_URL`). Without them the section says assessments are unavailable,
  and the rest of the app is unaffected.
- **Stored per topic, not per answer.** One record per account and topic holds the best and
  latest score, the number of attempts and the public flag. Answers are never stored.

## Capabilities

### New Capabilities

None. `skills-assessments` was introduced by `skills-assessments-soon` (#145).

### Modified Capabilities

- `skills-assessments`: the announcement becomes the working section (topics, topic page, take
  flow, scoring, results, retake, publishing a score), with its limits and failure handling.
- `resume-sharing`: the public page shows the owner's published assessment scores.

## Impact

- **Core** (`libs/core`): `assessment.ts` (topic derivation, question and result schemas,
  scoring helpers) and `ports/assessment-provider.ts`, `ports/assessment-result-store.ts`.
  `FailureProcessSchema` gains `assessment.prepare` and `assessment.grade`. The data inventory
  gains `assessment_results`.
- **API** (`apps/api`): routes `GET /assessments`, `POST /assessments/prepare`,
  `POST /assessments/grade`, `PUT /assessments/:topic/visibility`, `DELETE /assessments/:topic`.
  The public resume response gains `assessments`. Adapters: **this change owns**
  `adapters/synapset-assessments.ts` (`AssessmentProvider`) and
  `adapters/firestore-assessment-result-store.ts` (`AssessmentResultStore`), plus a memory store
  for dev and tests. Rate limits are `assessment_prepare` and `assessment_grade`. Account deletion
  erases `assessment_results`. `SYNAPSET_API_KEY` is bound in `main.ts`, and `SYNAPSET_URL` goes
  in `.env.deploy`.
- **Web** (`apps/web`): `routes/Assessments.tsx` (rewritten), `features/assessments/*` (topic page,
  take wizard, answer components, results), the full-screen routes, the public page's
  verified-skills panel, and copy in `messages/{en,es}.json`.
- **Cost.** No model call in resumegraph, and no allowance drawn. Synapset generates a topic once
  and serves it from its cache to every account. Its own per-key daily generation quota and daily
  budget bound the spend. Our per-account limits bound one account's share.
- **PII.** Synapset receives only the topic name (a skill such as "Kubernetes") and fixed style
  text. It receives no resume text, no account id and nothing else about the candidate. A score is
  personal data about performance. It is kept until the owner deletes it or the account, and
  published only by the owner's choice per topic. Answers are sent to Synapset for grading and
  never stored here; Synapset does not store them either. Account deletion erases every result.
  Traces and reports carry the topic's hash, never answers.

## Non-goals

- Text, code and other answer kinds (the registry is ready for them).
- Multiple-choice questions from the provider (a Synapset change).
- Topics typed by the candidate, or derived from roles and bullets by a model.
- Certificates, proctoring or anti-cheating measures. A score is practice the owner may choose to
  show, labelled as taken on Resume Graph, not a certification.
- Production Synapset: this change ships against Synapset dev. Production gets its own key once
  Synapset production is deployed (a configuration change, not a code change).
